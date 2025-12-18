import { useEffect } from 'react';
import PropTypes from 'prop-types';
import {
  getCanvases,
  getCanvasIndex,
  getLocale,
  getLayersForWindow,
  getVisibleCanvases,
  getMiradorCanvasWrapper,
  getWorkspace,
  setCanvas,
  updateLayers,
} from 'mirador';
import { buildChoiceGroupsForCanvas } from './ChoiceControl';

const buildPayloadForGroup = (group, targetIndex, layerConfig = {}) => group.optionIds.reduce((acc, id, index) => {
  const shouldBeVisible = index === targetIndex;
  const currentVisible = layerConfig[id]
    && typeof layerConfig[id].visibility === 'boolean'
    ? layerConfig[id].visibility
    : group.options[index]?.resource?.preferred ?? false;
  if (currentVisible !== shouldBeVisible) acc[id] = { visibility: shouldBeVisible };
  return acc;
}, {});

export function KeyboardNavigationControl({
  canvasIds = [],
  currentCanvasIndex = 0,
  isFocused = false,
  layerChoices = [],
  layerConfigs = {},
  selectCanvas,
  selectLayer,
  layerChoiceEnabled = false,
}) {
  useEffect(() => {
    if (!layerChoiceEnabled) return undefined;
    const handler = (event) => {
      if (!isFocused) return;
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;

      if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && canvasIds.length) {
        event.preventDefault();
        const direction = event.key === 'ArrowLeft' ? -1 : 1;
        const nextIndex = (currentCanvasIndex + direction + canvasIds.length) % canvasIds.length;
        selectCanvas(canvasIds[nextIndex]);
        return;
      }

      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        const direction = event.key === 'ArrowUp' ? -1 : 1;
        layerChoices.forEach((choice) => {
          choice.groups.forEach((group) => {
            if (!group.optionIds.length) return;
            const activeIndex = Math.max(
              0,
              group.optionIds.indexOf(group.activeOptionId ?? group.optionIds[0]),
            );
            const nextIndex = (activeIndex + direction + group.optionIds.length) % group.optionIds.length;
            const payload = buildPayloadForGroup(
              group,
              nextIndex,
              layerConfigs[choice.canvasId],
            );
            if (Object.keys(payload).length) selectLayer(choice.canvasId, payload);
          });
        });
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [
    canvasIds,
    currentCanvasIndex,
    isFocused,
    layerChoices,
    layerConfigs,
    layerChoiceEnabled,
    selectCanvas,
    selectLayer,
  ]);

  return null;
}

KeyboardNavigationControl.propTypes = {
  canvasIds: PropTypes.arrayOf(PropTypes.string),
  currentCanvasIndex: PropTypes.number,
  isFocused: PropTypes.bool,
  layerChoices: PropTypes.arrayOf(
    PropTypes.shape({
      canvasId: PropTypes.string.isRequired,
      groups: PropTypes.arrayOf(
        PropTypes.shape({
          activeOptionId: PropTypes.string.isRequired,
          optionIds: PropTypes.arrayOf(PropTypes.string).isRequired,
        }),
      ).isRequired,
    }),
  ),
  layerConfigs: PropTypes.object, // eslint-disable-line react/forbid-prop-types
  layerChoiceEnabled: PropTypes.bool,
  selectCanvas: PropTypes.func.isRequired,
  selectLayer: PropTypes.func.isRequired,
};

const mapStateToProps = (state, { windowId }) => {
  const canvases = getCanvases(state, { windowId }) || [];
  const getMiradorCanvas = getMiradorCanvasWrapper(state);
  const layerState = getLayersForWindow(state, { windowId }) || {};
  const locale = getLocale(state, {});
  const visibleCanvases = getVisibleCanvases(state, { windowId }) || [];

  const layerChoices = visibleCanvases.map((canvas) => (
    buildChoiceGroupsForCanvas(
      canvas,
      getMiradorCanvas(canvas),
      layerState[canvas.id] || {},
      locale,
    )
  )).filter(Boolean);
  return {
    canvasIds: canvases.map((canvas) => canvas.id),
    currentCanvasIndex: getCanvasIndex(state, { windowId }),
    isFocused: getWorkspace(state)?.focusedWindowId === windowId,
    layerChoices,
    layerConfigs: layerState,
    layerChoiceEnabled: state.windows && state.windows[windowId]?.layerChoiceActive,
  };
};

const mapDispatchToProps = (dispatch, { windowId }) => ({
  selectCanvas: (canvasId) => dispatch(setCanvas(windowId, canvasId)),
  selectLayer: (canvasId, payload) => dispatch(updateLayers(windowId, canvasId, payload)),
});

export default {
  target: 'Window',
  mode: 'add',
  name: 'KeyboardNavigationControl',
  component: KeyboardNavigationControl,
  mapStateToProps,
  mapDispatchToProps,
};
