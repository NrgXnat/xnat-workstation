<script setup lang="ts">
// Goes to the guide's own install instructions (which file to download for each platform),
// not straight to the Releases page, so that people pick the right file.
import { withBase } from 'vitepress';

const href = withBase('/03-installing-and-signing-in#installing');
</script>

<template>
  <a class="install-button" :href="href">
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M8 2v8m0 0L4.5 6.5M8 10l3.5-3.5M3 13h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <span>Install</span>
  </a>
</template>
