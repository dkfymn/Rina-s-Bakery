// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  vite: {
    resolve: {
      alias: [{ find: /^three$/, replacement: 'three/src/Three.js' }],
    },
    environments: {
      client: {
        build: {
          rolldownOptions: {
            output: {
              codeSplitting: {
                groups: [
                  {
                    name: 'three-webgl-programs',
                    test: /renderers[\\/]webgl[\\/]/,
                  },
                ],
              },
            },
          },
        },
      },
    },
  },
});
