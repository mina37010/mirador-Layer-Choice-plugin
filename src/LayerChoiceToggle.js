import PropTypes from 'prop-types';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import LayersIcon from '@mui/icons-material/Layers';
import CheckIcon from '@mui/icons-material/Check';
import { updateWindow } from 'mirador';

function LayerChoiceToggle({ enabled = false, toggleLayerChoice = () => {} }) {
  return (
    <MenuItem onClick={() => toggleLayerChoice(!enabled)}>
      <ListItemIcon>
        <LayersIcon fontSize="small" />
      </ListItemIcon>
      <ListItemText>
        {enabled ? 'Disable Layer Toggle' : 'Enable Layer Toggle'}
      </ListItemText>
      {enabled && <CheckIcon fontSize="small" />}
    </MenuItem>
  );
}

LayerChoiceToggle.propTypes = {
  enabled: PropTypes.bool,
  toggleLayerChoice: PropTypes.func,
};

const mapStateToProps = (state, { windowId }) => ({
  enabled: state.windows && state.windows[windowId]?.layerChoiceActive,
});

const mapDispatchToProps = (dispatch, { windowId }) => ({
  toggleLayerChoice: (enabled) => dispatch(updateWindow(
    windowId,
    { layerChoiceActive: enabled, layerChoiceResetToken: Date.now() },
  )),
});

export default {
  target: 'WindowTopBarPluginMenu',
  mode: 'add',
  name: 'LayerChoiceToggle',
  component: LayerChoiceToggle,
  mapStateToProps,
  mapDispatchToProps,
};
