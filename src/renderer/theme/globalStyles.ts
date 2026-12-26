import { makeStaticStyles } from '@fluentui/react-components';
import { simvizionPalette } from './simvizionTheme.js';

export const useGlobalStyles = makeStaticStyles({
  'html, body': {
    margin: 0,
    padding: 0,
    backgroundColor: simvizionPalette.window,
    overflowX: 'hidden',
  },
  '*::-webkit-scrollbar': {
    width: '6px',
    height: '6px',
  },
  '*::-webkit-scrollbar-track': {
    backgroundColor: simvizionPalette.scrollTrack,
  },
  '*::-webkit-scrollbar-thumb': {
    backgroundColor: simvizionPalette.scrollThumb,
    borderRadius: '999px',
  },
  '*::-webkit-scrollbar-thumb:hover': {
    backgroundColor: simvizionPalette.scrollThumbHover,
  },
  '*::-webkit-scrollbar-thumb:active': {
    backgroundColor: simvizionPalette.scrollThumbActive,
  },
  '*::-webkit-scrollbar-button': {
    display: 'none',
    width: 0,
    height: 0,
  },
});
