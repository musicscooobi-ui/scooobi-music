const fs = require("fs");
const path = require("path");
const { withDangerousMod } = require("expo/config-plugins");

// expo-audio draws the media notification with media3's "media3_icon_circular_play" drawable and has no
// option for another one. An app resource with the same name replaces a library's, so the white Scooobi
// mark is written under that name for every screen density.
const DRAWABLE = "media3_icon_circular_play.png";
const DENSITIES = ["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"];

/** Puts the white Scooobi mark in the Android status bar and media notification while music plays. */
module.exports = function withScooobiNotificationIcon(config) {
  return withDangerousMod(config, [
    "android",
    (config) => {
      const res = path.join(config.modRequest.platformProjectRoot, "app", "src", "main", "res");
      const source = path.join(config.modRequest.projectRoot, "assets", "notification");
      for (const density of DENSITIES) {
        const folder = path.join(res, `drawable-${density}`);
        fs.mkdirSync(folder, { recursive: true });
        fs.copyFileSync(path.join(source, `icon-${density}.png`), path.join(folder, DRAWABLE));
      }
      return config;
    },
  ]);
};
