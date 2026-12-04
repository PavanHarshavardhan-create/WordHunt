const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "msedge" });
  const errors = [];
  try {
    const a = await browser.newPage({ viewport: { width: 1440, height: 940 } }),
      b = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      });
    for (const p of [a, b]) {
      await p.emulateMedia({
        reducedMotion: p === b ? "reduce" : "no-preference",
      });
      p.setDefaultTimeout(30000);
      p.on("pageerror", (err) => errors.push(err.message));
      p.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      await p.goto("http://127.0.0.1:" + (process.env.TEST_PORT || "8134"));
      await p.waitForSelector(".mode");
      await p.waitForTimeout(650);
      await p.screenshot({ path: p === a ? "tmp/home.png" : "tmp/mobile.png" });
    }
    const click = (p, text) =>
      p.getByRole("button", { name: text, exact: true }).click();
    for (const p of [a, b]) {
      await click(p, "View map");
      // Every world needs unique scenery that decodes on both screen sizes.
      const names = await p.evaluate(() =>
        topics.map((topic) => scenes[topic]),
      );
      assert.ok(names.length >= 51);
      assert.equal(new Set(names).size, names.length);
      assert.equal(await p.locator(".stop").count(), names.length * 10);
      assert.equal(
        await p.locator(".stop:disabled").count(),
        names.length * 10 - 1,
      );
      assert.equal(await p.locator(".finale").count(), names.length);
      for (const [index, name] of names.entries()) {
        const scene = p.locator("#world-" + index);
        await scene.evaluate((el) =>
          el.scrollIntoView({ block: "start", behavior: "instant" }),
        );
        await p.waitForFunction(
          (i) => document.querySelector(".active-world")?.id === "world-" + i,
          index,
        );
        const source = await scene.locator("img").evaluate(async (img) => {
          await img.decode();
          return new URL(img.currentSrc).pathname;
        });
        assert.equal(
          source,
          "/images/" + name + (p === b ? "-tall" : "") + ".webp",
        );
        assert.equal(await scene.locator(".stop").count(), 10);
        assert.equal(
          await p.locator("#world-select").evaluate((el) => el.selectedIndex),
          index,
        );
        if (name === "space2" || name === "soap") {
          await scene.screenshot({
            path: "tmp/" + name + (p === b ? "-phone" : "") + ".png",
            animations: "disabled",
          });
        }
      }
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.waitForTimeout(500);
      await p.screenshot({
        path: p === a ? "tmp/map.png" : "tmp/map-phone.png",
        animations: "disabled",
      });
      await p.selectOption("#world-select", { index: 9 });
      await p.waitForFunction(
        () =>
          document.querySelector("#world-9").getBoundingClientRect().top < 200,
      );
      await p.locator(".map-tools button").click();
      await p.waitForFunction(() => window.scrollY < 5);
    }
    await click(b, "Menu");
    await click(b, "Dashboard");
    await a.click("#current");
    await a.waitForSelector(".board");
    for (let k = 0; k < 2; k++) {
      await click(a, "Hint");
      await a.waitForFunction(() => state.hint);
      const route = await a.evaluate(() => state.hint);
      for (let j = 0; j < route.length; j++) {
        const tile = a.locator('[data-cell="' + route[j] + '"]');
        if (k === 0) {
          const { x, y, width } = await tile.boundingBox();
          await a.mouse.move(x + width / 2, y + width / 2);
          if (!j) await a.mouse.down();
        } else {
          await tile.focus();
          await a.keyboard.press("Space");
        }
      }
      if (k === 0) await a.mouse.up();
      else await a.keyboard.press("Enter");
      await a.waitForFunction((num) => state.game.words.length === num, k + 1);
    }
    await click(a, "Back to Solo journey");
    await a.waitForSelector("#current");
    assert.match(
      await a.locator("#current").getAttribute("aria-label"),
      /^Level 2 /,
    );
    assert.equal(await a.locator(".cleared").count(), 1);
    await a.locator(".map-tools select").first().selectOption("6 × 6");
    assert.match(
      await a.locator("#current").getAttribute("aria-label"),
      /^Level 1 /,
    );
    await a.reload();
    await a.waitForFunction(() => me?.level === 1);
    await click(a, "Play level 2");
    await a.waitForSelector(".board");
    assert.equal(await a.evaluate(() => state.game.key), "s-4-2");
    await click(a, "Leave");
    await click(a, "Leave game");
    await a.waitForSelector("#current");
    await click(a, "Tasks");
    await a.locator("select").first().selectOption("9 × 9");
    await a.locator(".task").first().click();
    await a.waitForSelector('[data-cell="80"]');
    await click(a, "Leave");
    await click(a, "Leave game");
    await a.waitForSelector(".task");
    await b.locator(".mode.create").tap();
    await b.locator("select").first().selectOption("9 × 9");
    await click(b, "Start hunt");
    await b.waitForSelector(".board");
    await click(b, "Hint");
    await b.waitForFunction(() => state.hint);
    for (const i of await b.evaluate(() => state.hint))
      await b.locator('[data-cell="' + i + '"]').tap();
    await click(b, "Submit");
    await b.waitForFunction(() => state.game.words.length === 1);
    await b.screenshot({ path: "tmp/board.png" });
    await click(b, "Leave");
    await click(b, "Leave game");
    await b.waitForSelector("#count");
    for (const p of [a, b]) {
      if (p === b) await click(p, "Menu");
      await click(p, "Friends");
      await p.fill("#search", await (p === a ? b : a).evaluate(() => me.id));
      await p.locator("#people .friend-add").click();
      await p.locator("#people .friend-open").click();
    }
    await a.fill("#chat", "Ready?");
    await click(a, "Send");
    await b.getByText(/Ready\?/).waitFor();
    await click(a, "Challenge to duel");
    await click(b, "Accept duel");
    for (const p of [a, b]) await p.waitForSelector(".board");
    await click(a, "Leave");
    await click(a, "Leave game");
    await b.getByText("Duel won!").waitFor();
    await click(a, "Rankboard");
    await a.waitForSelector(".rank");
    await a.click(".user");
    await a.fill("[name=name]", "Ava");
    await click(a, "Save profile");
    await a.waitForFunction(() => me.name === "Ava");
    // A wide input or grid column can push the whole page off a small screen.
    for (const width of [320, 768, 1024, 1200]) {
      await a.setViewportSize({ width, height: 800 });
      for (const name of [
        "Dashboard",
        "Tasks",
        "Create new",
        "Multiplayer",
        "Discovered",
        "Friends",
        "Rankboard",
        "Profile",
        "Solo journey",
      ]) {
        const fits = await a.evaluate((name) => {
          go(name);
          return document.documentElement.scrollWidth <= innerWidth;
        }, name);
        assert.ok(fits, name + " overflows at " + width + "px");
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS desktop + mobile, keyboard, drag, touch, reload, tasks, chat, duel, rank, profile",
    );
  } finally {
    await browser.close();
  }
})();
