import { test, expect, expectApiOk } from './support/admin.js';

test('Todo groups filter independently and add to the correct Microsoft list', async ({ page, csrfToken }) => {
  const headers = { 'x-csrf-token': csrfToken };
  const previous = await (await page.request.get('/api/user/preferences')).json();
  const response = await page.request.post('/api/admin/dashboards', {
    headers, data: { name: 'Todo groups fixture' },
  });
  await expectApiOk(response, 'Create dashboard');
  const { id } = await response.json() as { id: string };
  const lists = ['Shopping', 'Home'].map(name => ({ id: crypto.randomUUID(), name, providerType: 'microsoft' }));
  const [shopping, home] = lists;
  const items = lists.map((list, orderIndex) => ({
    id: crypto.randomUUID(), title: list.name + ' done', listId: list.id, completed: 1, orderIndex,
  }));
  try {
    const configJson = JSON.stringify({ selectedListIds: lists.map(l => l.id), groupByList: true, showCompleted: true, maxItems: 2 });
    await expectApiOk(await page.request.put(`/api/admin/dashboards/${id}/layout`, {
      headers, data: { placeholders: [{ stableKey: crypto.randomUUID(), x: 0, y: 0, w: 6, h: 8,
        widgets: [{ type: 'todo', orderIndex: 0, configJson }] }] },
    }), 'Save Todo layout');
    await expectApiOk(await page.request.put('/api/user/preferences', {
      headers, data: { webDashboardId: id, mobileDashboardId: id },
    }), 'Select dashboard');
    await page.route('**/api/admin/todo/lists', route => route.fulfill({ json: lists }));
    let attempts = 0;
    await page.route('**/api/admin/todo/lists/*/items*', route => {
      const request = route.request();
      const listId = new URL(request.url()).pathname.split('/').at(-2);
      if (request.method() === 'POST') {
        expect(listId).toBe(shopping!.id);
        if (++attempts === 1) return route.fulfill({ status: 400, json: { message: 'Try again' } });
        const item = { ...items[0]!, completed: 0, id: crypto.randomUUID(), title: request.postDataJSON().title as string };
        items.push(item);
        return route.fulfill({ status: 201, json: item });
      }
      return route.fulfill({ json: items.filter(item => item.listId === listId) });
    });
    for (const width of [1920, 1440, 1024, 768, 390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme: width === 360 ? 'dark' : 'light' });
      await page.goto('/');
      const group = page.getByRole('region', { name: 'Shopping' });
      await expect(group.getByText('Shopping done')).toBeVisible();
      const checkbox = group.getByRole('button', { name: 'Mark incomplete' });
      expect(await checkbox.evaluate(el => [el.clientHeight, el.parentElement?.clientHeight])).toEqual([44, 44]);
      const disclosure = group.getByRole('button', { name: /Shopping.*open/ });
      const filter = group.getByRole('button', { name: 'Hide completed in Shopping' });
      const add = group.getByRole('button', { name: 'Add to Shopping' });
      await expect(add).toHaveText('');
      await expect(add.locator('svg')).toBeVisible();
      const [headingBox, filterBox, addBox] = await Promise.all([
        disclosure.boundingBox(), filter.boundingBox(), add.boundingBox(),
      ]);
      expect(filterBox?.y).toBe(headingBox?.y);
      expect(addBox?.y).toBe(headingBox?.y);
      const compact = (await group.evaluate(el => el.clientWidth)) < 448;
      await expect(filter.locator('svg')).toBeVisible({ visible: compact });
      await expect(filter.getByText('Hide completed')).toBeVisible({ visible: !compact });
      const sticky = await group.evaluate(section => {
        const scroller = section.parentElement!;
        const header = section.querySelector('h3')!.parentElement!;
        const previous = scroller.style.maxHeight;
        scroller.style.maxHeight = '100px';
        scroller.scrollTop = 22;
        const result = {
          scrolled: scroller.scrollTop > 0,
          gap: header.getBoundingClientRect().top - scroller.getBoundingClientRect().top,
        };
        scroller.scrollTop = 0;
        scroller.style.maxHeight = previous;
        return result;
      });
      expect(sticky).toEqual({ scrolled: true, gap: 0 });
      await disclosure.press('Space');
      await expect(disclosure).toHaveAttribute('aria-expanded', 'false');
      await expect(group.getByText('Shopping done')).toBeHidden();
      await expect(page.getByText('Home done')).toBeVisible();
      if (width === 360) {
        await page.reload();
        await expect(disclosure).toHaveAttribute('aria-expanded', 'false');
      }
      await disclosure.press('Enter');
      await expect(disclosure).toHaveAttribute('aria-expanded', 'true');
      await filter.click();
      await expect(group.getByText('Shopping done')).toBeHidden();
      await expect(page.getByText(home!.name + ' done')).toBeVisible();
      await group.getByRole('button', { name: 'Show completed in Shopping' }).click();
      await expect(group.getByText('Shopping done')).toBeVisible();
      expect(await group.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await page.getByRole('button', { name: 'Add to Shopping' }).click();
    const input = page.getByRole('textbox', { name: 'Add a task to Shopping' });
    await expect(input).toBeFocused();
    await input.fill('Apples');
    const header = page.getByRole('button', { name: /Shopping.*open/ });
    await header.click();
    await expect(input).toBeHidden();
    await header.click();
    await expect(input).toHaveValue('Apples');
    await input.press('Enter');
    await expect(page.getByText('Try again')).toBeVisible();
    await expect(input).toHaveValue('Apples');
    await input.press('Enter');
    await expect(page.getByText('Apples')).toBeVisible();
    const box = page.getByRole('button', { name: 'Mark complete', exact: true }).locator('span');
    const colors = await box.evaluate(el => {
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.borderTopColor];
    });
    expect(colors[0]).not.toBe('rgba(0, 0, 0, 0)');
    expect(colors[1]).not.toBe(colors[0]);
    await expect(input).toHaveValue('');

    for (const list of lists) {
      for (let index = 1; index <= 3; index++) {
        items.push({ id: crypto.randomUUID(), listId: list.id, title: list.name + ' history ' + index,
          completed: 1, orderIndex: index + 1 });
      }
    }
    await page.reload();
    const more = page.getByRole('button', { name: /Show more.*Shopping/ });
    const other = page.getByRole('button', { name: /Show more.*Home/ });
    await expect(more).toContainText('3 remaining');
    await expect(other).toContainText('2 remaining');
    await expect(page.getByRole('region', { name: 'Shopping' }).getByRole('button', { name: /^Mark / }).first())
      .toHaveAccessibleName('Mark complete');
    await header.click();
    await page.getByRole('button', { name: /Home.*open/ }).click();
    await expect(page.getByRole('button', { name: /Show more/ })).toHaveCount(0);
    await expect(page.getByText(/\+\d+ more/)).toHaveCount(0);
    await header.click();
    await more.click();
    await expect(more).toContainText('1 remaining');
    await more.click();
    await expect(page.getByText('Shopping history 3')).toBeVisible();
    await expect(more).toHaveCount(0);
    await page.getByRole('button', { name: /Home.*open/ }).click();
    await expect(other).toContainText('2 remaining');
    await page.getByRole('button', { name: 'Hide completed in Home' }).click();
    await expect(other).toHaveCount(0);

    const apples = items.find(item => item.title === 'Apples')!;
    let deletes = 0;
    await page.route('**/api/admin/todo/items/*', route => {
      expect(route.request().url()).toContain(apples.id);
      if (route.request().method() === 'DELETE') {
        deletes++;
        items.splice(items.indexOf(apples), 1);
        return route.fulfill({ status: 204 });
      }
      const changes = route.request().postDataJSON();
      if ('completed' in changes) {
        apples.completed = Number(changes.completed);
      } else {
        expect(changes).toEqual({ title: 'Pears', notes: 'Green', priority: 3, dueDate: '2030-07-01T00:00:00.000Z' });
        Object.assign(apples, changes);
      }
      return route.fulfill({ json: apples });
    });
    await page.getByRole('button', { name: 'Edit task: Apples' }).click();
    const editor = page.getByRole('dialog', { name: 'Edit task' });
    await editor.getByLabel('Title').fill('Pears');
    await editor.getByLabel('Notes').fill('Green');
    await editor.getByLabel('Due date').fill('2030-07-01');
    await expect(editor.getByRole('option')).toHaveCount(3);
    await editor.getByLabel('Importance').selectOption('3');
    expect(await editor.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await editor.getByRole('button', { name: 'Save changes' }).click();
    await expect(editor).toBeHidden();
    const shoppingGroup = page.getByRole('region', { name: 'Shopping' });
    await expect(shoppingGroup.getByText('Pears')).toBeVisible();
    await shoppingGroup.getByRole('button', { name: 'Mark complete', exact: true }).click();
    await expect.poll(() => apples.completed).toBe(1);
    const remove = shoppingGroup.getByRole('button', { name: 'Delete task: Pears' });
    await remove.click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
    expect(deletes).toBe(0);
    await remove.click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete task' }).click();
    await expect(shoppingGroup.getByText('Pears')).toHaveCount(0);
    expect(deletes).toBe(1);
  } finally {
    await page.request.put('/api/user/preferences', { headers, data: {
      webDashboardId: previous.webDashboardId ?? null, mobileDashboardId: previous.mobileDashboardId ?? null,
    } });
    await page.request.delete(`/api/admin/dashboards/${id}`, { headers });
  }
});
