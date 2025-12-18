import PropTypes from 'prop-types';
import flattenDeep from 'lodash/flattenDeep';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';
import {
  getVisibleCanvases,
  getCanvasLabel,
  getLayersForWindow,
  getLocale,
  getMiradorCanvasWrapper,
  updateLayers,
} from 'mirador';

const normalizeChoiceItem = (item) => {
  if (!item) return undefined;
  return item.id || item['@id'];
};

const asArray = (value) => {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
};

const getOptionLabel = (resource, locale, fallback) => {
  if (!resource || typeof resource.getLabel !== 'function') return fallback;
  const label = resource.getLabel();
  if (!label || typeof label.getValue !== 'function') return fallback;
  return label.getValue(locale || '') || fallback;
};

export const buildChoiceGroupsForCanvas = (canvas, miradorCanvas, layerMetadata, locale) => {
  const choiceDefinitions = [
    ...(canvas.getContent() || [])
      .map((annotation) => annotation && annotation.__jsonld && annotation.__jsonld.body)
      .filter((body) => body && body.type === 'Choice')
      .map((body, index) => ({
        id: body.id || `choice-${index}`,
        optionIds: (body.items || []).map((item) => normalizeChoiceItem(item)).filter(Boolean),
      })),
    ...(canvas.getImages() || [])
      .map((image) => image && image.__jsonld && image.__jsonld.resource)
      .filter((resource) => resource && resource['@type'] === 'oa:Choice')
      .map((resource, index) => ({
        id: resource['@id'] || `oa-choice-${index}`,
        optionIds: flattenDeep([
          asArray(resource.default),
          asArray(resource.item),
        ])
          .map((item) => normalizeChoiceItem(item))
          .filter(Boolean),
      })),
  ];

  const { imageResources } = miradorCanvas;

  const groups = choiceDefinitions.map((definition, index) => {
    const options = definition.optionIds.map((optionId, optionIndex) => {
      const resource = imageResources.find((candidate) => candidate.id === optionId);
      if (!resource) return null;

      return {
        fallbackLabel: `Option ${optionIndex + 1}`,
        id: resource.id,
        label: getOptionLabel(resource, locale, `Option ${optionIndex + 1}`),
        resource,
      };
    }).filter(Boolean);

    if (options.length <= 1) return null;

    const activeOptionId = options.find((option) => (
      layerMetadata[option.id]?.visibility === true
    ))?.id || options.find((option) => option.resource?.preferred)?.id || options[0].id;

    return {
      activeOptionId,
      id: `${canvas.id}-${definition.id || index}`,
      optionIds: options.map((option) => option.id),
      options,
    };
  }).filter(Boolean);

  if (!groups.length) return null;

  return {
    canvasId: canvas.id,
    canvasLabel: canvas.label || canvas.id,
    groups,
  };
};

export function ChoiceControl({
  choices = [],
  enabled = false,
  layerConfigs = {},
  selectChoice,
}) {
  if (!choices.length || !enabled) return null;

  const applySelection = (choice, group, targetIndex) => {
    const canvasLayers = layerConfigs[choice.canvasId] || {};
    const payload = group.optionIds.reduce((acc, id, index) => {
      const shouldBeVisible = index === targetIndex;
      const currentVisible = canvasLayers[id]
        && typeof canvasLayers[id].visibility === 'boolean'
        ? canvasLayers[id].visibility
        : group.options[index]?.resource?.preferred ?? false;
      if (currentVisible !== shouldBeVisible) acc[id] = { visibility: shouldBeVisible };
      return acc;
    }, {});

    if (Object.keys(payload).length === 0) return;
    selectChoice(choice.canvasId, payload);
  };

  return (
    <Stack
      direction="row"
      spacing={1}
      alignItems="center"
      justifyContent="center"
      sx={(theme) => ({
        padding: theme.spacing(0.5, 1),
        borderRadius: theme.shape.borderRadius,
        backgroundColor: alpha(theme.palette.background.paper, 0.9),
        boxShadow: theme.shadows[1],
        maxWidth: '100%',
        width: '100%',
      })}
    >
      <Typography variant="caption" sx={{ fontWeight: 600, whiteSpace: 'nowrap', textTransform: 'uppercase' }}>
        Layer:
      </Typography>
      <Stack
        direction="row"
        spacing={0.5}
        alignItems="center"
        sx={{ overflowX: 'auto', maxWidth: '100%' }}
      >
        {choices.map((choice) => (
          <Stack key={choice.canvasId} direction="row" spacing={0.5} alignItems="center">
            {choice.groups.map((group) => (
              <Stack
                direction="row"
                spacing={0.25}
                key={group.id}
                aria-label={`Choice options for ${choice.canvasLabel}`}
              >
                {group.options.map((option, index) => (
                  <Tooltip key={option.id} title={option.label || option.fallbackLabel} arrow>
                    <Button
                      size="small"
                      aria-label={option.label || option.fallbackLabel}
                      onClick={() => applySelection(choice, group, index)}
                      sx={{ minWidth: 28, padding: '1px 6px', fontSize: '0.7rem' }}
                      variant={group.activeOptionId === option.id ? 'contained' : 'outlined'}
                    >
                      {index + 1}
                    </Button>
                  </Tooltip>
                ))}
              </Stack>
            ))}
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}

ChoiceControl.propTypes = {
  choices: PropTypes.arrayOf(
    PropTypes.shape({
      canvasId: PropTypes.string.isRequired,
      canvasLabel: PropTypes.string.isRequired,
      groups: PropTypes.arrayOf(
        PropTypes.shape({
          activeOptionId: PropTypes.string.isRequired,
          id: PropTypes.string.isRequired,
          optionIds: PropTypes.arrayOf(PropTypes.string).isRequired,
          options: PropTypes.arrayOf(
            PropTypes.shape({
              fallbackLabel: PropTypes.string.isRequired,
              id: PropTypes.string.isRequired,
              label: PropTypes.string.isRequired,
              resource: PropTypes.object.isRequired, // eslint-disable-line react/forbid-prop-types
            }),
          ).isRequired,
        }),
      ).isRequired,
    }),
  ),
  layerConfigs: PropTypes.object, // eslint-disable-line react/forbid-prop-types
  enabled: PropTypes.bool,
  selectChoice: PropTypes.func.isRequired,
};

const mapStateToProps = (state, { windowId }) => {
  const canvases = getVisibleCanvases(state, { windowId }) || [];
  const getMiradorCanvas = getMiradorCanvasWrapper(state);
  const layerState = getLayersForWindow(state, { windowId }) || {};
  const locale = getLocale(state, {});

  const choices = canvases.map((canvas) => {
    const miradorCanvas = getMiradorCanvas(canvas);
    const canvasLabel = getCanvasLabel(state, { canvasId: canvas.id, windowId }) || canvas.id;
    const result = buildChoiceGroupsForCanvas(
      canvas,
      miradorCanvas,
      layerState[canvas.id] || {},
      locale,
    );
    if (!result) return null;
    return {
      ...result,
      canvasLabel,
    };
  }).filter(Boolean);
  return {
    choices,
    enabled: state.windows && state.windows[windowId]?.layerChoiceActive,
    layerConfigs: layerState,
    resetToken: state.windows && state.windows[windowId]?.layerChoiceResetToken,
  };
};

const mapDispatchToProps = (dispatch, { windowId }) => ({
  selectChoice: (canvasId, payload) => {
    dispatch(updateLayers(windowId, canvasId, payload));
  },
});

export default {
  target: 'WindowCanvasNavigationControls',
  mode: 'add',
  name: 'ChoiceControl',
  component: ChoiceControl,
  mapStateToProps,
  mapDispatchToProps,
};
