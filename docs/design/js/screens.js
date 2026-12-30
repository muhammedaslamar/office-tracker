/* "All screens": every scene in a small live frame. */
(() => {
  const SIZES = { phone: [390, 844], desktop: [1440, 900] };

  const frame = ([name, scene]) => {
    const [width, height] = SIZES[scene.size];
    return `<figure class="screen screen--${scene.size}"><figcaption><a href="#scene-${name}">${scene.title}</a></figcaption><div class="screen__window"><iframe src="frame.html#scene-${name}" width="${width}" height="${height}" title="${scene.title}" loading="lazy" tabindex="-1"></iframe></div></figure>`;
  };

  const section = (title, scenes) =>
    scenes.length
      ? `<section><h2>${title}</h2><div class="screens">${scenes.map(frame).join("")}</div></section>`
      : "";

  OT.views["all-screens"] = {
    area: "screens",
    render() {
      const scenes = Object.entries(OT.scenes);
      const pick = (area, size) => scenes.filter(([, s]) => s.area === area && s.size === size);
      return `<div class="gallery"><header><h1>All screens</h1><p>Select a name to open the screen at full size. All people and times are made up.</p></header>
        ${section("Sign in and first setup", pick("auth", "phone"))}
        ${section("User app on a phone", pick("user", "phone"))}
        ${section("User app on a computer", pick("user", "desktop"))}
        ${section("Admin on a computer", pick("admin", "desktop"))}
        ${section("Admin on a phone", pick("admin", "phone"))}</div>`;
    },
  };
})();
