import { createPortal } from 'react-dom';
import { Toaster as Sonner } from 'sonner';
import { useTheme } from '../../state/settings.js';

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const theme = useTheme().resolved;

  // Outside #root and marked to stay live while a modal overlay makes the
  // rest of the page inert.
  return createPortal(
    <div data-modal-keep>
      <Sonner
        theme={theme}
        className="toaster group"
        toastOptions={{
          classNames: {
            toast:
              'group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg',
            description: 'group-[.toast]:text-muted-foreground',
            actionButton: 'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground',
            cancelButton: 'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground',
          },
        }}
        {...props}
      />
    </div>,
    document.body,
  );
};

export { Toaster };
