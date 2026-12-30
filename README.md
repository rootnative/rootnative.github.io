<!--
  This file is mirrored to rootnative/.github → profile/README.md (the org front page).
  The mirror copy uses absolute raw.githubusercontent.com asset URLs (it lives in a
  different repo); this copy uses relative paths. When you edit one, sync the other.
  The banner in assets/ comes from `yarn build:banner`. The texts mirror lib/libraries.ts.
-->

<a href="https://rootnative.org/"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme-banner-dark.svg">
  <img src="assets/readme-banner-light.svg" alt="Root Native" width="100%">
</picture></a>

**Open-source packages for React Native and Expo.** A healthy app starts below the surface: Root Native builds the roots under it, from the web runtime, the components, the motion and the gestures to the tools around them.

[Website](https://rootnative.org/) · [Showcase](https://rootnative.org/showcase) · [Examples](https://github.com/raajnadar/waypoint) · [All repositories](https://github.com/orgs/rootnative/repositories)

**Community:** [Discord](https://discord.gg/T8VuYTk2Qs) · [Bluesky](https://bsky.app/profile/rootnative.org) · [X](https://x.com/rootnative_org) · [Instagram](https://www.instagram.com/rootnative_org/)

### The core

A web runtime, components, animation and gestures: the interface and how it behaves. Take what you need: only **ui** needs another one, **inertia**, for its motion.

| Project | What it does | Install |
| :-- | :-- | :-- |
| [**web**](https://rootnative.org/web/)<br><img src="https://img.shields.io/npm/v/@rootnative/web?style=flat-square&label=&color=555" alt="npm version of @rootnative/web"> | A standalone web runtime for React Native. You write react-native, and it runs in the browser as a real web app. | `npm install @rootnative/web-expo` |
| [**ui**](https://rootnative.org/ui/)<br><img src="https://img.shields.io/npm/v/@rootnative/components?style=flat-square&label=&color=555" alt="npm version of @rootnative/components"> | Material Design 3 is the default look, not the only one. Change the theme, one component, or its source code. | `npx rootnative create my-app` |
| [**inertia**](https://rootnative.org/inertia/)<br><img src="https://img.shields.io/npm/v/@rootnative/inertia?style=flat-square&label=&color=555" alt="npm version of @rootnative/inertia"> | Animations as props. No shared values, no worklets, no useAnimatedStyle to write. | `npx expo install @rootnative/inertia` |
| [**impulse**](https://rootnative.org/impulse/)<br><img src="https://img.shields.io/npm/v/@rootnative/impulse?style=flat-square&label=&color=555" alt="npm version of @rootnative/impulse"> | Gestures as intents. You write a tap, a drag or a long press, not a builder chain. | `npx expo install @rootnative/impulse` |

### More from Root Native

Tools for your builds, your layout checks and your app size, and games.

| Project | What it does | Install |
| :-- | :-- | :-- |
| [**devhub**](https://rootnative.org/devhub/)<br><img src="https://img.shields.io/npm/v/@rootnative/devhub?style=flat-square&label=&color=555" alt="npm version of @rootnative/devhub"> | Keep every Expo dev build on your machine. Find the one that matches your code, and launch it. | `npm install --global @rootnative/devhub` |
| [**loupe**](https://github.com/rootnative/loupe)<br><img src="https://img.shields.io/npm/v/@rootnative/loupe?style=flat-square&label=&color=555" alt="npm version of @rootnative/loupe"> | Layout checks for iOS and Android, built for AI agents. Your agent gets exact numbers, not a guess from a screenshot. | `npx -y @rootnative/loupe mcp` |
| [**deadwood**](https://rootnative.org/deadwood/)<br><img src="https://img.shields.io/npm/v/@rootnative/deadwood?style=flat-square&label=&color=555" alt="npm version of @rootnative/deadwood"> | Finds the code and assets that your React Native or Expo app ships but never uses, and tells you how to cut them. | `npx @rootnative/deadwood check dist` |
| [**game&#8209;engine**](https://github.com/rootnative/game-engine)<br><img src="https://img.shields.io/npm/v/@rootnative/game-engine?style=flat-square&label=&color=555" alt="npm version of @rootnative/game-engine"> | A 2D and 3D engine that runs inside Expo Go. No custom native build, no eject. | `npx expo install @rootnative/game-engine` |
