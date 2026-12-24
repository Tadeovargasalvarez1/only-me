// BASE_URL: subcarpeta en la que se sirve la web, sin barra (la usa scripts/publicar-web.sh).
module.exports = ({ config }) => ({ ...config, experiments: { ...config.experiments, ...(process.env.BASE_URL && { baseUrl: `/${process.env.BASE_URL}` }) } });
