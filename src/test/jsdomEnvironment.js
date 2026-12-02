import { builtinEnvironments } from 'vitest/environments';

export default {
  ...builtinEnvironments.jsdom,
  async setup(global, options) {
    const { AbortController, AbortSignal } = global;
    const env = await builtinEnvironments.jsdom.setup(global, options);
    global.AbortController = AbortController;
    global.AbortSignal = AbortSignal;
    return env;
  },
};
