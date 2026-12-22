import app from '../../app.json';
import { version } from '../../package.json';
import desktop from '../../src-tauri/tauri.conf.json';

it('has the same version everywhere', () => {
  expect([app.expo.version, desktop.version]).toEqual([version, version]);
});
