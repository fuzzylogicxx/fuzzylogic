export default {
  // Lets templates check the environment, as `app.environment`.
  // Netlify sets CONTEXT to "production", "deploy-preview", "branch-deploy" or "dev".
  // It isn't set when I build on my own machine.
  // https://docs.netlify.com/build/configure-builds/environment-variables/#build-metadata
  environment: process.env.CONTEXT || 'development',
};
