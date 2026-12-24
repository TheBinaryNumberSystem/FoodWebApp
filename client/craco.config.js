const path = require("path");

const MODULE_DIRS = [
  path.resolve(__dirname, "auth-app"),
  path.resolve(__dirname, "customer-app"),
  path.resolve(__dirname, "restaurant-app"),
  path.resolve(__dirname, "admin-app"),
];

module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      // Allow importing shared frontend modules outside client/src/
      const scopePluginIndex = webpackConfig.resolve.plugins.findIndex(
        (plugin) => plugin && plugin.constructor && plugin.constructor.name === "ModuleScopePlugin"
      );
      if (scopePluginIndex !== -1) {
        webpackConfig.resolve.plugins.splice(scopePluginIndex, 1);
      }

      // Include modular app folders in CRA's Babel transpilation rule
      const oneOfRule = webpackConfig.module.rules.find((rule) => Array.isArray(rule.oneOf));
      if (oneOfRule) {
        for (const rule of oneOfRule.oneOf) {
          if (
            rule.loader &&
            rule.loader.includes("babel-loader") &&
            rule.include
          ) {
            const includes = Array.isArray(rule.include) ? rule.include : [rule.include];
            rule.include = [...includes, ...MODULE_DIRS];
          }
        }
      }

      return webpackConfig;
    },
  },
};
