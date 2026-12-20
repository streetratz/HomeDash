import { describe, expect, it } from 'vitest';
import { buildImageUrl, captionFromKey, type PhotoAccess } from '../usePhotoFrame.js';

const signedIn: PhotoAccess = { authenticated: true, sourceId: 'src-1' };

describe('photo frame URLs (#35)', () => {
  it('uses URL-list entries directly instead of the folder endpoint', () => {
    expect(buildImageUrl(signedIn, 'https://photos.lan/a.jpg')).toBe('https://photos.lan/a.jpg');
  });

  it('encodes folder keys containing % and non-ASCII characters', () => {
    expect(buildImageUrl(signedIn, 'Trips/100% fun ñ.jpg')).toBe(
      '/api/photos/serve?sourceId=src-1&key=Trips%2F100%25%20fun%20%C3%B1.jpg',
    );
  });

  it('builds captions without throwing on raw % in filenames', () => {
    expect(captionFromKey('Trips/100% fun.jpg')).toBe('100% fun');
    expect(captionFromKey('https://photos.lan/Beach%20Day.png?w=800')).toBe('Beach Day');
    expect(captionFromKey('https://photos.lan/bad%E0.png')).toBe('bad%E0');
  });
});
