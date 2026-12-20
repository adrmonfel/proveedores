// El puerto del backend lo exporta devops-desktop.sh: cada worktree tiene el suyo.
const puertoBackend = process.env.BACKEND_PORT || 8080;

export default {
  '/api': {
    target: `http://localhost:${puertoBackend}`,
    secure: false,
    changeOrigin: true,
  },
};
