// The default VitePress theme, plus an Install button beside the search box.
import DefaultTheme from 'vitepress/theme';
import { h } from 'vue';
import InstallButton from './InstallButton.vue';
import './custom.css';

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, {
    'nav-bar-content-before': () => h(InstallButton),
  }),
};
