/**
 * test-resolve.mjs - lets `node --test` load the app's own modules, which
 * import each other without the ".js" ending (Vite resolves that; Node
 * doesn't). Used only by `npm run test:unit` (v0.14.0); no packages needed.
 */
import { register } from 'node:module';

register(
  'data:text/javascript,' + encodeURIComponent(`
    export async function resolve(specifier, context, next) {
      try {
        return await next(specifier, context);
      } catch (err) {
        if (err?.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.') && !/\\.[cm]?jsx?$/.test(specifier)) {
          return next(specifier + '.js', context);
        }
        throw err;
      }
    }
  `),
  import.meta.url,
);
