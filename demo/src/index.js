import Mirador from 'mirador';
import miradorDownloadPlugins from '../../src';

const config = {
  id: 'demo',
  miradorDownloadPlugin: {
    restrictDownloadOnSizeDefinition: true,
  },
  windows: [
    {
      loadedManifest: 'https://iiif.io/api/cookbook/recipe/0033-choice/manifest.json',
    },
  ],
};

Mirador.viewer(config, [...miradorDownloadPlugins]);
