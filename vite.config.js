import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'es2022',
    rollupOptions: {
      input: [
        'index.html',
        'team.html',
        'owner.html',
        'sale.html',
        'customer.html',
        'privacy.html',
        'terms.html',
        'changes.html',
        'start.html',
        'afford.html',
      ],
    },
  },
});
