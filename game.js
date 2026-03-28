const canvas = document.getElementById("game");
      const ctx = canvas.getContext("2d", { alpha: false });

      const ui = {
        sceneTitle: document.getElementById("sceneTitle"),
        objective: document.getElementById("objective"),
        dialogueWrap: document.getElementById("dialogueWrap"),
        speaker: document.getElementById("speaker"),
        line: document.getElementById("line"),
        hint: document.getElementById("hint"),
        toast: document.getElementById("centerToast"),
        hpNameA: document.getElementById("hpNameA"),
        hpFillA: document.getElementById("hpFillA"),
        hpMetaA: document.getElementById("hpMetaA"),
        hpNameB: document.getElementById("hpNameB"),
        hpFillB: document.getElementById("hpFillB"),
        hpMetaB: document.getElementById("hpMetaB"),
        inventoryWrap: document.getElementById("inventoryWrap"),
        invSlots: document.getElementById("invSlots"),
        invHandA: document.getElementById("invHandA"),
        invHandB: document.getElementById("invHandB"),
        charNameA: document.getElementById("charNameA"),
        charNameB: document.getElementById("charNameB"),
        charImgA: document.getElementById("charImgA"),
        charImgB: document.getElementById("charImgB"),
        equipA_weapon: document.getElementById("equipA_weapon"),
        equipA_head: document.getElementById("equipA_head"),
        equipA_body: document.getElementById("equipA_body"),
        equipA_accessory: document.getElementById("equipA_accessory"),
        equipB_weapon: document.getElementById("equipB_weapon"),
        equipB_head: document.getElementById("equipB_head"),
        equipB_body: document.getElementById("equipB_body"),
        equipB_accessory: document.getElementById("equipB_accessory"),
        equipA_weapon_item: document.getElementById("equipA_weapon_item"),
        equipA_head_item: document.getElementById("equipA_head_item"),
        equipA_body_item: document.getElementById("equipA_body_item"),
        equipA_accessory_item: document.getElementById("equipA_accessory_item"),
        equipB_weapon_item: document.getElementById("equipB_weapon_item"),
        equipB_head_item: document.getElementById("equipB_head_item"),
        equipB_body_item: document.getElementById("equipB_body_item"),
        equipB_accessory_item: document.getElementById("equipB_accessory_item"),
      };

      const nowMs = () => performance.now();

      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

      const rectsOverlap = (a, b) =>
        a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

      const ease = (t) => 1 - Math.pow(1 - t, 3);

      const keys = new Map();
      const pressed = new Set();
      window.addEventListener("keydown", (e) => {
        if (keys.get(e.code) !== true) pressed.add(e.code);
        keys.set(e.code, true);
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"].includes(e.code)) e.preventDefault();
      });
      window.addEventListener("keyup", (e) => keys.set(e.code, false));

      const input = {
        down(code) {
          return keys.get(code) === true;
        },
        pressed(code) {
          return pressed.has(code) === true;
        },
      };

      const createAudio = () => {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return null;
        const ctx = new AudioContext();
        const beep = (freq, duration, gain) => {
          if (ctx.state === "suspended") ctx.resume();
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = freq;
          g.gain.value = gain;
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + duration);
        };
        return { ctx, beep };
      };

      const audio = createAudio();

      const COLORS = {
        adult: "#9fe7ff",
        child: "#ffd28b",
        dog: "#c5c7d8",
        box: "#cdb6ff",
        platform: "#1c2448",
        platformTop: "#2b3770",
        shard: "#a9b8ff",
        gate: "#7e8bff",
        switch: "#ffb4cf",
        danger: "#ff5a8b",
      };

      const TILE = 32;

      const makeScene = (id, name, background, width, height, config) => ({
        id,
        name,
        background,
        w: width,
        h: height,
        platforms: config.platforms ?? [],
        passThroughPlatforms: config.passThroughPlatforms ?? [],
        shards: (config.shards ?? []).map((s) => ({ ...s, collected: false })),
        triggers: (config.triggers ?? []).map((t) => ({ ...t, fired: false })),
        boxes: (config.boxes ?? []).map((b, i) => ({
          id: b.id ?? `${id}-box-${i}`,
          x: b.x,
          y: b.y,
          spawnX: b.x,
          spawnY: b.y,
          w: b.w ?? 44,
          h: b.h ?? 34,
          vx: 0,
          vy: 0,
          grounded: false,
        })),
        gate: config.gate ?? null,
        switches: (config.switches ?? []).map((s) => ({ ...s, pressed: false })),
        exits: config.exits ?? [],
        requiredShards: config.requiredShards ?? 0,
      });

      const SCENES = [
        makeScene(
          "home",
          "家：温暖的屋檐",
          { type: "gradient", a: "#1a1230", b: "#14314a", glow: "#ffdf9b" },
          2400,
          900,
          {
            platforms: [
              { x: 0, y: 820, w: 2400, h: 80 },
              { x: 300, y: 740, w: 260, h: 28 },
              { x: 640, y: 680, w: 260, h: 28 },
              { x: 980, y: 620, w: 260, h: 28 },
              { x: 1350, y: 720, w: 300, h: 28 },
              { x: 1710, y: 660, w: 260, h: 28 },
            ],
            passThroughPlatforms: [{ x: 1120, y: 770, w: 220, h: 18 }],
            shards: [
              { x: 360, y: 700, r: 12, label: "饭香" },
              { x: 700, y: 640, r: 12, label: "木头味" },
              { x: 1760, y: 620, r: 12, label: "衣柜的樟脑" },
            ],
            requiredShards: 3,
            triggers: [
              {
                id: "meet",
                zone: { x: 140, y: 760, w: 280, h: 80 },
                sequence: [
                  { who: "成年我", text: "……我不是在项目里吗？怎么会回到这里。" },
                  { who: "小时候的我", text: "你站在我家门口发呆。你是谁？" },
                  { who: "成年我", text: "别怕。我只是……迷路了。" },
                  { who: "小时候的我", text: "迷路的人会有这种眼神吗？像把什么藏起来了。" },
                ],
              },
              {
                id: "dog",
                zone: { x: 560, y: 760, w: 220, h: 80 },
                sequence: [
                  { who: "小狗", text: "汪！汪汪！" },
                  { who: "成年我", text: "它还在……这不是梦该有的细节。" },
                  { who: "小时候的我", text: "它只跟熟人摇尾巴。你是不是认识我？" },
                ],
              },
              {
                id: "evade",
                zone: { x: 1030, y: 560, w: 240, h: 110 },
                sequence: [
                  { who: "小时候的我", text: "你从哪里来？你知道我以后会怎样吗？" },
                  { who: "成年我", text: "别问未来。问了也只会更难受。" },
                  { who: "小时候的我", text: "你不是不想说，你是不敢说，对不对？" },
                ],
              },
            ],
            gate: { x: 2160, y: 724, w: 90, h: 96, open: false, label: "去学校" },
            exits: [{ x: 2230, y: 690, w: 150, h: 140, to: "school" }],
          }
        ),
        makeScene(
          "school",
          "学校：回声的走廊",
          { type: "gradient", a: "#0e1d2e", b: "#1a2a5a", glow: "#a4b7ff" },
          2800,
          900,
          {
            platforms: [
              { x: 0, y: 820, w: 2800, h: 80 },
              { x: 340, y: 720, w: 380, h: 28 },
              { x: 820, y: 660, w: 300, h: 28 },
              { x: 1240, y: 600, w: 360, h: 28 },
              { x: 1700, y: 700, w: 420, h: 28 },
              { x: 2240, y: 640, w: 340, h: 28 },
            ],
            passThroughPlatforms: [
              { x: 520, y: 770, w: 240, h: 18 },
              { x: 1520, y: 770, w: 240, h: 18 },
            ],
            shards: [
              { x: 420, y: 680, r: 12, label: "粉笔" },
              { x: 900, y: 620, r: 12, label: "铃声" },
              { x: 1310, y: 560, r: 12, label: "操场风" },
              { x: 2340, y: 600, r: 12, label: "同桌的笑" },
            ],
            requiredShards: 4,
            boxes: [
              { id: "boxA", x: 560, y: 740, w: 48, h: 36 },
              { id: "boxB", x: 640, y: 740, w: 48, h: 36 },
            ],
            switches: [
              { id: "s1", x: 1020, y: 792, w: 44, h: 16, role: "adult" },
              { id: "s2", x: 1160, y: 792, w: 44, h: 16, role: "child" },
            ],
            gate: { x: 1440, y: 724, w: 110, h: 96, open: false, label: "走廊门" },
            triggers: [
              {
                id: "misunderstand",
                zone: { x: 690, y: 610, w: 280, h: 120 },
                sequence: [
                  { who: "小时候的我", text: "你看起来好累。是因为长大吗？" },
                  { who: "成年我", text: "长大不是坏事。只是有时候，压力会把人压扁。" },
                  { who: "小时候的我", text: "那我现在的努力，会不会最后也变成这样？" },
                  { who: "成年我", text: "我不想你害怕。所以我才不敢说。" },
                  { who: "小时候的我", text: "可你越不说，我越觉得你把未来当成了灾难。" },
                ],
              },
              {
                id: "dog2",
                zone: { x: 1660, y: 660, w: 300, h: 120 },
                sequence: [
                  { who: "小狗", text: "呜……汪。" },
                  { who: "成年我", text: "它好像在劝我们别吵。" },
                  { who: "小时候的我", text: "你说你迷路，但你连我家味道都记得。" },
                  { who: "成年我", text: "……我没想骗你。我只是怕你失望。" },
                ],
              },
            ],
            exits: [{ x: 2660, y: 690, w: 140, h: 140, to: "playground" }],
          }
        ),
        makeScene(
          "playground",
          "游乐场：旋转的光",
          { type: "gradient", a: "#1b1032", b: "#2e1753", glow: "#ff9bd7" },
          3000,
          900,
          {
            platforms: [
              { x: 0, y: 820, w: 3000, h: 80 },
              { x: 360, y: 700, w: 340, h: 28 },
              { x: 820, y: 620, w: 320, h: 28 },
              { x: 1260, y: 540, w: 320, h: 28 },
              { x: 1680, y: 620, w: 320, h: 28 },
              { x: 2140, y: 700, w: 380, h: 28 },
            ],
            passThroughPlatforms: [{ x: 1500, y: 770, w: 220, h: 18 }],
            shards: [
              { x: 420, y: 660, r: 12, label: "棉花糖" },
              { x: 900, y: 580, r: 12, label: "旋转木马" },
              { x: 1320, y: 500, r: 12, label: "摩天轮灯" },
              { x: 2200, y: 660, r: 12, label: "放学路" },
            ],
            requiredShards: 4,
            triggers: [
              {
                id: "fight",
                zone: { x: 1120, y: 500, w: 420, h: 170 },
                sequence: [
                  { who: "小时候的我", text: "你一直躲着回答。你是不是……就是我？" },
                  { who: "成年我", text: "如果我说是，你会怎么想？" },
                  { who: "小时候的我", text: "我会觉得未来把你弄坏了。" },
                  { who: "成年我", text: "不是未来弄坏我，是我把所有事都一个人扛着。" },
                  { who: "小时候的我", text: "那我现在的开心算什么？会不会全都消失？" },
                  { who: "小狗", text: "汪！汪汪！" },
                ],
              },
              {
                id: "seed",
                zone: { x: 2360, y: 650, w: 360, h: 170 },
                sequence: [
                  { who: "成年我", text: "我不是来抢走你的快乐。我是来把它捡回来。" },
                  { who: "小时候的我", text: "那就别再装作没事。你可以累，但别把自己丢了。" },
                  { who: "成年我", text: "……好。我们先一起把门打开。然后我会试着说清楚。" },
                ],
              },
            ],
            gate: { x: 2760, y: 724, w: 120, h: 96, open: false, label: "记忆出口" },
            exits: [{ x: 2860, y: 690, w: 140, h: 140, to: "end" }],
          }
        ),
      ];

      const dialogueState = {
        active: false,
        queue: [],
        index: 0,
      };

      const showToast = (text, ms) => {
        ui.toast.textContent = text;
        ui.toast.style.display = "block";
        window.clearTimeout(showToast._t);
        showToast._t = window.setTimeout(() => {
          ui.toast.style.display = "none";
        }, ms);
      };

      const startDialogue = (sequence) => {
        world.ui.inventoryOpen = false;
        ui.inventoryWrap.style.display = "none";
        dialogueState.active = true;
        dialogueState.queue = sequence;
        dialogueState.index = 0;
        ui.dialogueWrap.style.display = "block";
        ui.hint.textContent = "空格继续";
        syncDialogueUI();
        if (audio) audio.beep(520, 0.06, 0.03);
      };

      const endDialogue = () => {
        dialogueState.active = false;
        dialogueState.queue = [];
        dialogueState.index = 0;
        ui.dialogueWrap.style.display = "none";
      };

      const syncDialogueUI = () => {
        const item = dialogueState.queue[dialogueState.index];
        ui.speaker.textContent = item?.who ?? "";
        ui.line.textContent = item?.text ?? "";
      };

      const advanceDialogue = () => {
        if (!dialogueState.active) return;
        const next = dialogueState.index + 1;
        if (next >= dialogueState.queue.length) {
          endDialogue();
          if (audio) audio.beep(392, 0.07, 0.02);
          return;
        }
        dialogueState.index = next;
        syncDialogueUI();
        if (audio) audio.beep(610, 0.05, 0.02);
      };

      const cooldownText = (v) => (v <= 0 ? "就绪" : `${v.toFixed(1)}s`);

      const INV_W = 6;
      const INV_H = 6;
      const INV_CAP = 5;

      const invIndex = (x, y) => y * INV_W + x;
      const invClampX = (x) => clamp(x, 0, INV_W - 1);
      const invClampY = (y) => clamp(y, 0, INV_H - 1);

      const invStackText = (s) => (s ? `${s.label}\n×${s.count}` : "（空）");

      const addItemToInventory = (itemId, label, count = 1, kind = "misc", equipSlot = null, stats = null, heal = 0) => {
        let left = count;
        while (left > 0) {
          let placed = false;
          for (const slot of world.inventory.slots) {
            if (!slot) continue;
            if (slot.id !== itemId) continue;
            if (slot.count >= INV_CAP) continue;
            slot.count += 1;
            left -= 1;
            placed = true;
            if (left <= 0) break;
          }
          if (placed) continue;
          const emptyIdx = world.inventory.slots.findIndex((s) => !s);
          if (emptyIdx === -1) {
            showToast("背包已满。", 700);
            break;
          }
          world.inventory.slots[emptyIdx] = { id: itemId, label, count: 1, kind, equipSlot, stats, heal };
          left -= 1;
        }
      };

      const equipKeyFromCursor = (x, y) => {
        if (x === 0 && y === 0) return "weapon";
        if (x === 1 && y === 0) return "head";
        if (x === 0 && y === 1) return "body";
        return "accessory";
      };

      const tryGiveToHandOrInventory = (handKey, stack) => {
        const hand = world.ui[handKey];
        if (!hand) {
          world.ui[handKey] = { stack: { ...stack }, fromIndex: -1 };
          return;
        }
        if (hand.stack.id === stack.id && hand.stack.count < INV_CAP) {
          const can = INV_CAP - hand.stack.count;
          const move = Math.min(can, stack.count);
          hand.stack.count += move;
          stack.count -= move;
        }
        if (stack.count > 0)
          addItemToInventory(
            stack.id,
            stack.label,
            stack.count,
            stack.kind ?? "misc",
            stack.equipSlot ?? null,
            stack.stats ?? null,
            stack.heal ?? 0
          );
      };

      const countItem = (itemId) => {
        let c = 0;
        for (const s of world.inventory.slots) if (s?.id === itemId) c += s.count;
        if (world.ui.handAdult?.stack?.id === itemId) c += world.ui.handAdult.stack.count;
        if (world.ui.handChild?.stack?.id === itemId) c += world.ui.handChild.stack.count;
        return c;
      };

      const consumeOneFromInventory = (itemId) => {
        for (let i = 0; i < world.inventory.slots.length; i++) {
          const s = world.inventory.slots[i];
          if (!s || s.id !== itemId) continue;
          s.count -= 1;
          if (s.count <= 0) world.inventory.slots[i] = null;
          return true;
        }
        return false;
      };

      const inventoryConfirm = (who) => {
        const cursor = who === "adult" ? world.ui.cursorAdult : world.ui.cursorChild;
        const equipCursor = who === "adult" ? world.ui.equipCursorAdult : world.ui.equipCursorChild;
        const focusKey = who === "adult" ? "focusAdult" : "focusChild";
        const handKey = who === "adult" ? "handAdult" : "handChild";
        const player = who === "adult" ? adult : child;
        const focus = world.ui[focusKey];

        const hand = world.ui[handKey];
        if (focus === "equip") {
          const slotKey = equipKeyFromCursor(equipCursor.x, equipCursor.y);
          const equipped = player.equipment[slotKey];

          if (!hand) {
            if (!equipped) return;
            world.ui[handKey] = { stack: { ...equipped }, fromIndex: -1 };
            player.equipment[slotKey] = null;
            return;
          }

          const held = hand.stack;
          if (held.kind !== "equip" || held.equipSlot !== slotKey) {
            showToast("这件物品不能装备到这里。", 600);
            return;
          }

          const takeOne = { ...held, count: 1 };
          held.count -= 1;
          if (held.count <= 0) world.ui[handKey] = null;

          if (!equipped) {
            player.equipment[slotKey] = takeOne;
            return;
          }

          player.equipment[slotKey] = takeOne;
          tryGiveToHandOrInventory(handKey, { ...equipped, count: 1 });
          return;
        }

        const idx = invIndex(cursor.x, cursor.y);
        const slot = world.inventory.slots[idx];

        if (!hand) {
          if (!slot) return;
          world.ui[handKey] = { stack: { ...slot }, fromIndex: idx };
          world.inventory.slots[idx] = null;
          return;
        }

        const held = hand.stack;
        if (!slot) {
          world.inventory.slots[idx] = held;
          world.ui[handKey] = null;
          return;
        }

        if (slot.id === held.id && slot.count < INV_CAP) {
          const can = INV_CAP - slot.count;
          const move = Math.min(can, held.count);
          slot.count += move;
          held.count -= move;
          if (held.count <= 0) world.ui[handKey] = null;
          return;
        }

        world.inventory.slots[idx] = held;
        world.ui[handKey] = { stack: { ...slot }, fromIndex: idx };
      };

      const updateInventoryInputs = () => {
        const moveBag = (who, dx, dy) => {
          const cursor = who === "adult" ? world.ui.cursorAdult : world.ui.cursorChild;
          const focusKey = who === "adult" ? "focusAdult" : "focusChild";
          const equipCursor = who === "adult" ? world.ui.equipCursorAdult : world.ui.equipCursorChild;

          const nextX = invClampX(cursor.x + dx);
          const nextY = invClampY(cursor.y + dy);

          if (dx > 0 && cursor.x === INV_W - 1) {
            world.ui[focusKey] = "equip";
            equipCursor.x = 0;
            equipCursor.y = 0;
            return;
          }

          cursor.x = nextX;
          cursor.y = nextY;
        };

        const moveEquip = (who, dx, dy) => {
          const focusKey = who === "adult" ? "focusAdult" : "focusChild";
          const equipCursor = who === "adult" ? world.ui.equipCursorAdult : world.ui.equipCursorChild;
          const cursor = who === "adult" ? world.ui.cursorAdult : world.ui.cursorChild;

          const nx = clamp(equipCursor.x + dx, 0, 1);
          const ny = clamp(equipCursor.y + dy, 0, 1);

          if (dx < 0 && equipCursor.x === 0) {
            world.ui[focusKey] = "bag";
            cursor.x = INV_W - 1;
            return;
          }

          equipCursor.x = nx;
          equipCursor.y = ny;
        };

        if (world.ui.focusAdult === "bag") {
          if (input.pressed("KeyW")) moveBag("adult", 0, -1);
          if (input.pressed("KeyS")) moveBag("adult", 0, 1);
          if (input.pressed("KeyA")) moveBag("adult", -1, 0);
          if (input.pressed("KeyD")) moveBag("adult", 1, 0);
        } else {
          if (input.pressed("KeyW")) moveEquip("adult", 0, -1);
          if (input.pressed("KeyS")) moveEquip("adult", 0, 1);
          if (input.pressed("KeyA")) moveEquip("adult", -1, 0);
          if (input.pressed("KeyD")) moveEquip("adult", 1, 0);
        }

        if (world.ui.focusChild === "bag") {
          if (input.pressed("ArrowUp")) moveBag("child", 0, -1);
          if (input.pressed("ArrowDown")) moveBag("child", 0, 1);
          if (input.pressed("ArrowLeft")) moveBag("child", -1, 0);
          if (input.pressed("ArrowRight")) moveBag("child", 1, 0);
        } else {
          if (input.pressed("ArrowUp")) moveEquip("child", 0, -1);
          if (input.pressed("ArrowDown")) moveEquip("child", 0, 1);
          if (input.pressed("ArrowLeft")) moveEquip("child", -1, 0);
          if (input.pressed("ArrowRight")) moveEquip("child", 1, 0);
        }

        if (input.pressed("CapsLock")) inventoryConfirm("adult");
        if (input.pressed("Enter")) inventoryConfirm("child");
      };

      const syncStatusUI = () => {
        ui.hpNameA.textContent = adult.name;
        ui.hpNameB.textContent = child.name;

        ui.hpFillA.style.width = `${clamp(adult.hp / adult.maxHp, 0, 1) * 100}%`;
        ui.hpFillB.style.width = `${clamp(child.hp / child.maxHp, 0, 1) * 100}%`;
        ui.hpFillA.style.background = adult.color;
        ui.hpFillB.style.background = child.color;

        const sSmall = countItem("potion:small");
        const sBig = countItem("potion:big");
        ui.hpMetaA.textContent = `HP ${adult.hp}/${adult.maxHp} | 攻 ${adult.atk} | 药 ${sSmall}/${sBig}`;
        ui.hpMetaB.textContent = `HP ${child.hp}/${child.maxHp} | 攻 ${child.atk} | 药 ${sSmall}/${sBig}`;
      };

      const equipLabel = (it) => {
        if (!it) return "（空）";
        const atk = it.stats?.atk ?? 0;
        const hp = it.stats?.hp ?? 0;
        const sp = it.stats?.speedMul ?? 1;
        const parts = [];
        if (atk) parts.push(`+${atk}攻`);
        if (hp) parts.push(`+${hp}血`);
        if (sp !== 1) parts.push("减速");
        return parts.length ? `${it.label}（${parts.join("，")}）` : it.label;
      };

      const applyEquipmentStats = (p) => {
        let maxHp = p.baseMaxHp;
        let atk = p.baseAtk;
        let speedMul = p.baseSpeedMul;
        for (const k of ["weapon", "head", "body", "accessory"]) {
          const it = p.equipment[k];
          if (!it?.stats) continue;
          atk += it.stats.atk ?? 0;
          maxHp += it.stats.hp ?? 0;
          if (typeof it.stats.speedMul === "number") speedMul *= it.stats.speedMul;
        }
        p.maxHp = Math.max(1, Math.round(maxHp));
        p.atk = Math.round(atk);
        p.speedMul = clamp(speedMul, 0.5, 1.25);
        p.hp = clamp(p.hp, 0, p.maxHp);
      };

      const usePotion = (p, preferBig) => {
        if (p.hp >= p.maxHp) return false;
        const missing = p.maxHp - p.hp;
        const big = countItem("potion:big") > 0;
        const small = countItem("potion:small") > 0;
        if (!big && !small) return false;

        let id = "potion:small";
        let heal = 20;
        if (preferBig && big) {
          id = "potion:big";
          heal = 50;
        } else if (missing >= 50 && big) {
          id = "potion:big";
          heal = 50;
        } else if (!small && big) {
          id = "potion:big";
          heal = 50;
        }

        if (!consumeOneFromInventory(id)) return false;
        p.hp = clamp(p.hp + heal, 0, p.maxHp);
        if (audio) audio.beep(660, 0.05, 0.02);
        return true;
      };

      const syncInventoryUI = () => {
        ui.inventoryWrap.style.display = world.ui.inventoryOpen ? "block" : "none";
        if (!world.ui.inventoryOpen) return;

        if (!ui._invCells) {
          ui._invCells = [];
          for (let i = 0; i < INV_W * INV_H; i++) {
            const el = document.createElement("div");
            el.className = "slot";
            const labelEl = document.createElement("div");
            labelEl.className = "slotLabel";
            const countEl = document.createElement("div");
            countEl.className = "slotCount";
            el.appendChild(labelEl);
            el.appendChild(countEl);
            ui.invSlots.appendChild(el);
            ui._invCells.push({ el, labelEl, countEl });
          }
        }

        const aI = invIndex(world.ui.cursorAdult.x, world.ui.cursorAdult.y);
        const bI = invIndex(world.ui.cursorChild.x, world.ui.cursorChild.y);
        const heldA = world.ui.handAdult?.fromIndex ?? -1;
        const heldB = world.ui.handChild?.fromIndex ?? -1;

        for (let i = 0; i < ui._invCells.length; i++) {
          const slot = world.inventory.slots[i];
          const cell = ui._invCells[i];
          cell.labelEl.textContent = slot ? slot.label.slice(0, 2) : "";
          cell.countEl.textContent = slot ? String(slot.count) : "";
          cell.countEl.style.display = slot ? "block" : "none";

          cell.el.classList.toggle("cursorAdult", world.ui.focusAdult === "bag" && i === aI);
          cell.el.classList.toggle("cursorChild", world.ui.focusChild === "bag" && i === bI);
          cell.el.classList.toggle("slotHeld", i === heldA || i === heldB);
        }

        ui.invHandA.textContent = invStackText(world.ui.handAdult?.stack ?? null);
        ui.invHandB.textContent = invStackText(world.ui.handChild?.stack ?? null);

        ui.charNameA.textContent = `${adult.name}（HP ${adult.hp}/${adult.maxHp}）`;
        ui.charNameB.textContent = `${child.name}（HP ${child.hp}/${child.maxHp}）`;

        const equipA = adult.equipment;
        const equipB = child.equipment;
        ui.equipA_weapon_item.textContent = equipLabel(equipA.weapon);
        ui.equipA_head_item.textContent = equipLabel(equipA.head);
        ui.equipA_body_item.textContent = equipLabel(equipA.body);
        ui.equipA_accessory_item.textContent = equipLabel(equipA.accessory);
        ui.equipB_weapon_item.textContent = equipLabel(equipB.weapon);
        ui.equipB_head_item.textContent = equipLabel(equipB.head);
        ui.equipB_body_item.textContent = equipLabel(equipB.body);
        ui.equipB_accessory_item.textContent = equipLabel(equipB.accessory);

        const clearEquipCursors = () => {
          ui.equipA_weapon.classList.remove("cursorAdult", "cursorChild");
          ui.equipA_head.classList.remove("cursorAdult", "cursorChild");
          ui.equipA_body.classList.remove("cursorAdult", "cursorChild");
          ui.equipA_accessory.classList.remove("cursorAdult", "cursorChild");
          ui.equipB_weapon.classList.remove("cursorAdult", "cursorChild");
          ui.equipB_head.classList.remove("cursorAdult", "cursorChild");
          ui.equipB_body.classList.remove("cursorAdult", "cursorChild");
          ui.equipB_accessory.classList.remove("cursorAdult", "cursorChild");
        };
        clearEquipCursors();

        const slotEl = (who, k) => {
          if (who === "adult") {
            if (k === "weapon") return ui.equipA_weapon;
            if (k === "head") return ui.equipA_head;
            if (k === "body") return ui.equipA_body;
            return ui.equipA_accessory;
          }
          if (k === "weapon") return ui.equipB_weapon;
          if (k === "head") return ui.equipB_head;
          if (k === "body") return ui.equipB_body;
          return ui.equipB_accessory;
        };

        if (world.ui.focusAdult === "equip") {
          const k = equipKeyFromCursor(world.ui.equipCursorAdult.x, world.ui.equipCursorAdult.y);
          slotEl("adult", k).classList.add("cursorAdult");
        }
        if (world.ui.focusChild === "equip") {
          const k = equipKeyFromCursor(world.ui.equipCursorChild.x, world.ui.equipCursorChild.y);
          slotEl("child", k).classList.add("cursorChild");
        }
      };

      const world = {
        sceneIndex: 0,
        scene: SCENES[0],
        camera: { x: 0, y: 0, w: canvas.width, h: canvas.height },
        time: 0,
        ui: {
          inventoryOpen: false,
          cursorAdult: { x: 0, y: 0 },
          cursorChild: { x: 5, y: 5 },
          focusAdult: "bag",
          focusChild: "bag",
          equipCursorAdult: { x: 0, y: 0 },
          equipCursorChild: { x: 0, y: 0 },
          handAdult: null,
          handChild: null,
        },
        inventory: { seeded: false, slots: Array.from({ length: INV_W * INV_H }, () => null) },
        reconcile: { active: false, progress: 0, near: false },
        chapterEnded: false,
      };

      const makePlayer = (id, name, color, spawnX, spawnY, mapping) => ({
        id,
        name,
        color,
        x: spawnX,
        y: spawnY,
        w: 22,
        h: 34,
        vx: 0,
        vy: 0,
        grounded: false,
        coyote: 0,
        jumpBuffer: 0,
        facing: 1,
        mapping,
        carry: { shardCount: 0 },
        mood: 0,
        baseMaxHp: 100,
        baseSpeedMul: 1,
        baseAtk: 0,
        maxHp: 100,
        hp: 100,
        atk: 0,
        speedMul: 1,
        dash: { time: 0, cooldown: 0 },
        equipment: { weapon: null, head: null, body: null, accessory: null },
      });

      const adult = makePlayer("adult", "成年我", COLORS.adult, 120, 740, {
        left: "KeyA",
        right: "KeyD",
        jump: "KeyW",
        down: "KeyS",
        interact: "KeyQ",
        soothe: "KeyR",
        skill1: "KeyF",
      });

      const child = makePlayer("child", "小时候的我", COLORS.child, 220, 740, {
        left: "ArrowLeft",
        right: "ArrowRight",
        jump: "ArrowUp",
        down: "ArrowDown",
        interact: "Enter",
        soothe: "ShiftRight",
        skill1: "ShiftLeft",
      });

      const charSvg = (main, accent) => {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="90" viewBox="0 0 220 90">
  <rect width="220" height="90" rx="12" fill="rgba(10,14,26,0.0)"/>
  <g shape-rendering="crispEdges">
    <rect x="104" y="14" width="12" height="12" fill="${main}"/>
    <rect x="92" y="26" width="36" height="12" fill="${main}"/>
    <rect x="86" y="38" width="48" height="12" fill="${main}"/>
    <rect x="92" y="50" width="36" height="18" fill="${main}"/>
    <rect x="98" y="68" width="10" height="12" fill="${main}"/>
    <rect x="112" y="68" width="10" height="12" fill="${main}"/>
    <rect x="96" y="30" width="6" height="6" fill="rgba(10,14,26,0.75)"/>
    <rect x="118" y="30" width="6" height="6" fill="rgba(10,14,26,0.75)"/>
    <rect x="82" y="44" width="6" height="6" fill="${accent}"/>
    <rect x="132" y="44" width="6" height="6" fill="${accent}"/>
  </g>
</svg>`;
        return `data:image/svg+xml,${encodeURIComponent(svg)}`;
      };
      ui.charImgA.src = charSvg(adult.color, "rgba(255,210,139,0.9)");
      ui.charImgB.src = charSvg(child.color, "rgba(159,231,255,0.9)");

      const dog = {
        x: 420,
        y: 770,
        w: 26,
        h: 18,
        vx: 0,
        vy: 0,
        grounded: false,
        targetBias: 0,
      };

      const getScene = () => world.scene;

      const resetForScene = (sceneId) => {
        const idx = SCENES.findIndex((s) => s.id === sceneId);
        if (idx === -1) return;
        world.sceneIndex = idx;
        world.scene = SCENES[idx];
        world.reconcile.active = false;
        world.reconcile.progress = 0;
        world.reconcile.near = false;
        world.chapterEnded = sceneId === "end";
        for (const b of world.scene.boxes) {
          b.x = b.spawnX;
          b.y = b.spawnY;
          b.vx = 0;
          b.vy = 0;
          b.grounded = false;
        }

        const spawn = (id) => {
          if (id === "home") return { ax: 120, ay: 740, bx: 220, by: 740, dx: 420, dy: 770 };
          if (id === "school") return { ax: 140, ay: 740, bx: 260, by: 740, dx: 520, dy: 770 };
          if (id === "playground") return { ax: 140, ay: 740, bx: 260, by: 740, dx: 500, dy: 770 };
          return { ax: 120, ay: 740, bx: 220, by: 740, dx: 420, dy: 770 };
        };

        const s = spawn(sceneId);
        adult.x = s.ax;
        adult.y = s.ay;
        adult.vx = 0;
        adult.vy = 0;
        child.x = s.bx;
        child.y = s.by;
        child.vx = 0;
        child.vy = 0;
        dog.x = s.dx;
        dog.y = s.dy;
        dog.vx = 0;
        dog.vy = 0;

        if (sceneId === "home" && world.inventory.seeded !== true) {
          addItemToInventory("equip:weapon:iron", "铁剑", 1, "equip", "weapon", { atk: 10 });
          addItemToInventory("equip:head:paper", "纸帽", 1, "equip", "head");
          addItemToInventory("equip:body:iron", "铁盔甲", 1, "equip", "body", { hp: 20, speedMul: 0.85 });
          addItemToInventory("potion:small", "小药剂", 5, "consumable", null, null, 20);
          addItemToInventory("potion:big", "大药剂", 2, "consumable", null, null, 50);
          world.inventory.seeded = true;
        }

        ui.sceneTitle.textContent = `第一章：回忆与误会 · ${world.scene.name}`;
        updateObjectiveText();
      };

      const updateObjectiveText = () => {
        const scene = getScene();
        const collected = scene.shards.filter((s) => s.collected).length;
        const required = scene.requiredShards ?? 0;
        let extra = "";
        if (scene.id === "school") extra = " | 踏板开门：人或箱子都能压住粉色踏板";
        if (scene.id === "playground") extra = " | 安抚化解：两人靠近并同时按下“安抚”";
        if (scene.id === "home") extra = " | 互动：靠近门按 Q/Enter/空格 前往下一段";
        ui.objective.textContent = `收集记忆碎片：${collected}/${required}${extra}`;
      };

      const shouldPassThrough = (player) => input.down(player.mapping.down) && player.vy > 10;

      const moveAndCollide = (body, dt, scene, passThroughPredicate) => {
        const solids = [...scene.platforms];
        const pass = [...scene.passThroughPlatforms];
        const considerPass = (platform) => !passThroughPredicate || passThroughPredicate(platform);

        body.grounded = false;
        body.x += body.vx * dt;
        {
          const box = { x: body.x, y: body.y, w: body.w, h: body.h };
          for (const p of solids) {
            if (!rectsOverlap(box, p)) continue;
            if (body.vx > 0) body.x = p.x - body.w;
            if (body.vx < 0) body.x = p.x + p.w;
            body.vx = 0;
            box.x = body.x;
          }
        }

        body.y += body.vy * dt;
        {
          const box = { x: body.x, y: body.y, w: body.w, h: body.h };
          for (const p of solids) {
            if (!rectsOverlap(box, p)) continue;
            if (body.vy > 0) {
              body.y = p.y - body.h;
              body.vy = 0;
              body.grounded = true;
              box.y = body.y;
            } else if (body.vy < 0) {
              body.y = p.y + p.h;
              body.vy = 0;
              box.y = body.y;
            }
          }
          for (const p of pass) {
            if (!rectsOverlap(box, p)) continue;
            if (body.vy > 0 && box.y + box.h - body.vy * dt <= p.y + 2 && considerPass(p)) {
              body.y = p.y - body.h;
              body.vy = 0;
              body.grounded = true;
              box.y = body.y;
            }
          }
        }

        body.x = clamp(body.x, 0, scene.w - body.w);
        body.y = clamp(body.y, 0, scene.h - body.h);
      };

      const updatePlayer = (player, dt) => {
        if (dialogueState.active || world.chapterEnded || world.ui.inventoryOpen) {
          player.vx *= 0.86;
          player.vy += 1600 * dt;
          moveAndCollide(player, dt, getScene(), () => true);
          return;
        }

        const scene = getScene();
        const baseAcc = player.id === "adult" ? 1900 : 2100;
        const baseMaxSpeed = player.id === "adult" ? 280 : 310;
        const acc = baseAcc * player.speedMul;
        const maxSpeed = baseMaxSpeed * player.speedMul;
        const friction = player.grounded ? 0.82 : 0.94;

        let dir = 0;
        if (input.down(player.mapping.left)) dir -= 1;
        if (input.down(player.mapping.right)) dir += 1;
        if (dir !== 0) player.facing = dir;

        player.dash.cooldown = Math.max(0, player.dash.cooldown - dt);
        if (input.pressed(player.mapping.skill1) && player.dash.cooldown <= 0) {
          player.dash.time = 0.14;
          player.dash.cooldown = 1.05;
          if (audio) audio.beep(880, 0.04, 0.02);
        }

        if (player.dash.time > 0) {
          player.dash.time = Math.max(0, player.dash.time - dt);
          player.vx = player.facing * 720;
          player.vy = Math.min(player.vy, 260);
        } else {
          player.vx += dir * acc * dt;
          player.vx = clamp(player.vx, -maxSpeed, maxSpeed);
          if (dir === 0) player.vx *= friction;
        }

        const jumpPressed = input.down(player.mapping.jump);
        if (jumpPressed) player.jumpBuffer = Math.max(player.jumpBuffer, 0.12);
        else player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);

        if (player.grounded) player.coyote = 0.1;
        else player.coyote = Math.max(0, player.coyote - dt);

        if (player.jumpBuffer > 0 && player.coyote > 0) {
          player.vy = -520;
          player.jumpBuffer = 0;
          player.coyote = 0;
          if (audio) audio.beep(740, 0.04, 0.02);
        }

        const wantPass = shouldPassThrough(player);
        player.vy += 1600 * dt;
        if (player.vy > 900) player.vy = 900;

        moveAndCollide(
          player,
          dt,
          scene,
          () => {
            if (!wantPass) return true;
            return false;
          }
        );
      };

      const updateDog = (dt) => {
        if (dialogueState.active || world.chapterEnded || world.ui.inventoryOpen) {
          dog.vx *= 0.84;
          dog.vy += 1600 * dt;
          moveAndCollide(dog, dt, getScene(), () => true);
          return;
        }
        const scene = getScene();
        const aDist = Math.abs((adult.x + adult.w / 2) - (dog.x + dog.w / 2));
        const bDist = Math.abs((child.x + child.w / 2) - (dog.x + dog.w / 2));
        const target = aDist + dog.targetBias < bDist ? adult : child;

        const tx = target.x + target.w / 2 + (target.facing >= 0 ? -42 : 42);
        const dx = tx - (dog.x + dog.w / 2);
        const dir = Math.sign(dx);
        const want = Math.abs(dx) > 14 ? dir : 0;

        const speed = 240;
        dog.vx += want * 1600 * dt;
        dog.vx = clamp(dog.vx, -speed, speed);
        if (want === 0) dog.vx *= dog.grounded ? 0.78 : 0.92;

        dog.vy += 1600 * dt;
        if (dog.vy > 900) dog.vy = 900;

        moveAndCollide(
          dog,
          dt,
          scene,
          () => true
        );
      };

      const resolvePlayerVsBoxes = (player, dt) => {
        const scene = getScene();
        for (const b of scene.boxes) {
          const pBox = { x: player.x, y: player.y, w: player.w, h: player.h };
          const bBox = { x: b.x, y: b.y, w: b.w, h: b.h };
          if (!rectsOverlap(pBox, bBox)) continue;

          const dx1 = player.x + player.w - b.x;
          const dx2 = b.x + b.w - player.x;
          const dy1 = player.y + player.h - b.y;
          const dy2 = b.y + b.h - player.y;
          const penX = Math.min(dx1, dx2);
          const penY = Math.min(dy1, dy2);

          if (penX < penY) {
            if (dx1 < dx2) player.x -= dx1;
            else player.x += dx2;
            const push = clamp(player.vx, -420, 420);
            b.vx += push * 0.8;
            player.vx *= 0.2;
          } else {
            if (dy1 < dy2) {
              player.y -= dy1;
              if (player.vy > 0) player.vy = 0;
              player.grounded = true;
            } else {
              player.y += dy2;
              if (player.vy < 0) player.vy = 0;
            }
          }

          player.x = clamp(player.x, 0, scene.w - player.w);
          player.y = clamp(player.y, 0, scene.h - player.h);
        }
      };

      const resolveBoxVsBox = (a, b) => {
        const aBox = { x: a.x, y: a.y, w: a.w, h: a.h };
        const bBox = { x: b.x, y: b.y, w: b.w, h: b.h };
        if (!rectsOverlap(aBox, bBox)) return;

        const dx1 = a.x + a.w - b.x;
        const dx2 = b.x + b.w - a.x;
        const dy1 = a.y + a.h - b.y;
        const dy2 = b.y + b.h - a.y;
        const penX = Math.min(dx1, dx2);
        const penY = Math.min(dy1, dy2);

        if (penX < penY) {
          const shift = penX / 2;
          if (dx1 < dx2) {
            a.x -= shift;
            b.x += shift;
          } else {
            a.x += shift;
            b.x -= shift;
          }
          const tmp = a.vx;
          a.vx = b.vx * 0.6;
          b.vx = tmp * 0.6;
        } else {
          const shift = penY / 2;
          if (dy1 < dy2) {
            a.y -= shift;
            b.y += shift;
          } else {
            a.y += shift;
            b.y -= shift;
          }
          a.vy *= 0.2;
          b.vy *= 0.2;
        }
      };

      const updateBoxes = (dt) => {
        if (dialogueState.active || world.chapterEnded || world.ui.inventoryOpen) return;
        const scene = getScene();
        if (!scene.boxes.length) return;
        for (const b of scene.boxes) {
          b.vx *= b.grounded ? 0.82 : 0.94;
          b.vy += 1600 * dt;
          if (b.vy > 900) b.vy = 900;
          moveAndCollide(b, dt, scene, () => true);
        }
        for (let i = 0; i < scene.boxes.length; i++) {
          for (let j = i + 1; j < scene.boxes.length; j++) {
            resolveBoxVsBox(scene.boxes[i], scene.boxes[j]);
          }
        }
      };

      const updateShards = () => {
        const scene = getScene();
        const pA = { x: adult.x, y: adult.y, w: adult.w, h: adult.h };
        const pB = { x: child.x, y: child.y, w: child.w, h: child.h };
        for (const s of scene.shards) {
          if (s.collected) continue;
          const box = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 };
          if (rectsOverlap(pA, box) || rectsOverlap(pB, box)) {
            s.collected = true;
            addItemToInventory(`memory:${s.label}`, s.label, 1);
            if (audio) audio.beep(980, 0.05, 0.025);
            updateObjectiveText();
          }
        }
      };

      const updateTriggers = () => {
        return;
      };

      const updateGateAndExits = (dt) => {
        const scene = getScene();
        if (!scene.gate) return;

        const collected = scene.shards.filter((s) => s.collected).length;
        const canOpenByShards = collected >= (scene.requiredShards ?? 0);

        let extraOpen = true;
        if (scene.id === "school") {
          extraOpen = scene.switches.every((s) => s.pressed);
        }

        if (scene.id === "playground") {
          extraOpen = world.reconcile.progress >= 1;
        }

        scene.gate.open = canOpenByShards && extraOpen;

        const gateBox = { x: scene.gate.x, y: scene.gate.y, w: scene.gate.w, h: scene.gate.h };
        if (!scene.gate.open) {
          const a = { x: adult.x, y: adult.y, w: adult.w, h: adult.h };
          const b = { x: child.x, y: child.y, w: child.w, h: child.h };
          if (rectsOverlap(a, gateBox)) {
            adult.x = scene.gate.x - adult.w - 1;
            adult.vx = 0;
          }
          if (rectsOverlap(b, gateBox)) {
            child.x = scene.gate.x - child.w - 1;
            child.vx = 0;
          }
        }

        for (const ex of scene.exits) {
          if (!scene.gate.open) continue;
          const zone = { x: ex.x, y: ex.y, w: ex.w, h: ex.h };
          const a = { x: adult.x, y: adult.y, w: adult.w, h: adult.h };
          const b = { x: child.x, y: child.y, w: child.w, h: child.h };
          const inside = rectsOverlap(a, zone) && rectsOverlap(b, zone);
          if (!inside) continue;

          const wants =
            input.pressed(adult.mapping.interact) ||
            input.pressed(child.mapping.interact) ||
            input.pressed("Space");

          if (wants) {
            if (audio) audio.beep(440, 0.08, 0.03);
            resetForScene(ex.to);
          } else {
            showToast(`两人一起靠近并按 Q/Enter/空格 进入：${scene.gate.label}`, 500);
          }
        }
      };

      const updateSwitches = () => {
        const scene = getScene();
        if (!scene.switches.length) return;
        const aBox = { x: adult.x, y: adult.y, w: adult.w, h: adult.h };
        const bBox = { x: child.x, y: child.y, w: child.w, h: child.h };
        for (const sw of scene.switches) {
          const box = { x: sw.x, y: sw.y - 4, w: sw.w, h: sw.h + 8 };
          const onA = rectsOverlap(aBox, box);
          const onB = rectsOverlap(bBox, box);
          const onAnyCrate = scene.boxes.some((b) => rectsOverlap({ x: b.x, y: b.y, w: b.w, h: b.h }, box));
          if (sw.role === "adult") sw.pressed = onA || onAnyCrate;
          if (sw.role === "child") sw.pressed = onB || onAnyCrate;
        }
      };

      const updateReconcile = (dt) => {
        const scene = getScene();
        if (scene.id !== "playground") return;

        const ax = adult.x + adult.w / 2;
        const bx = child.x + child.w / 2;
        const ay = adult.y + adult.h / 2;
        const by = child.y + child.h / 2;
        const dist = Math.hypot(ax - bx, ay - by);
        const near = dist < 64;
        world.reconcile.near = near;

        const sootheA = input.down(adult.mapping.soothe);
        const sootheB = input.down(child.mapping.soothe);
        const both = near && sootheA && sootheB && !dialogueState.active && !world.ui.inventoryOpen;

        if (both) {
          if (!world.reconcile.active) {
            world.reconcile.active = true;
            if (audio) audio.beep(330, 0.09, 0.03);
          }
          world.reconcile.progress = clamp(world.reconcile.progress + dt * 0.22, 0, 1);
          dog.targetBias = -30;
        } else {
          world.reconcile.active = false;
          world.reconcile.progress = clamp(world.reconcile.progress - dt * 0.08, 0, 1);
          dog.targetBias = 0;
        }
      };

      const updateCamera = (dt) => {
        const scene = getScene();
        world.camera.w = canvas.width;
        world.camera.h = canvas.height;

        const cx = (adult.x + child.x) / 2 + 120;
        const cy = (adult.y + child.y) / 2 - 60;

        const targetX = clamp(cx - world.camera.w / 2, 0, scene.w - world.camera.w);
        const targetY = clamp(cy - world.camera.h / 2, 0, scene.h - world.camera.h);

        world.camera.x = world.camera.x + (targetX - world.camera.x) * (1 - Math.pow(0.001, dt));
        world.camera.y = world.camera.y + (targetY - world.camera.y) * (1 - Math.pow(0.001, dt));
      };

      const updateObjectiveToasts = () => {
        const scene = getScene();
        if (scene.id === "school") {
          const on = scene.switches.filter((s) => s.pressed).length;
          if (on === 2) showToast("踏板同时按下：门闩松动了。", 350);
          else if (on === 1) showToast("还差一个踏板被压住（可以推箱子）。", 350);
        }
        if (scene.id === "playground") {
          if (world.reconcile.progress >= 1) showToast("你们的呼吸逐渐同步。门开了。", 350);
          else if (world.reconcile.near) showToast("靠近并同时按下“安抚”，让误会慢慢松开。", 350);
        }
      };

      const renderBackground = (scene) => {
        if (scene.background?.type === "gradient") {
          const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
          g.addColorStop(0, scene.background.a);
          g.addColorStop(1, scene.background.b);
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const glow = scene.background.glow ?? "#ffffff";
          const x = canvas.width * 0.72;
          const y = canvas.height * 0.24;
          const r = canvas.height * 0.36;
          const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
          rg.addColorStop(0, `${glow}55`);
          rg.addColorStop(0.55, `${glow}12`);
          rg.addColorStop(1, `${glow}00`);
          ctx.fillStyle = rg;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else {
          ctx.fillStyle = "#0b1020";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      };

      const drawRect = (x, y, w, h, fill, stroke) => {
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, w, h);
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
        }
      };

      const renderScene = () => {
        const scene = getScene();
        renderBackground(scene);

        const cam = world.camera;
        ctx.save();
        ctx.translate(-cam.x, -cam.y);

        const gridAlpha = scene.id === "home" ? 0.06 : scene.id === "school" ? 0.08 : 0.05;
        ctx.fillStyle = `rgba(255,255,255,${gridAlpha})`;
        for (let x = 0; x < scene.w; x += TILE * 2) ctx.fillRect(x, 0, 1, scene.h);
        for (let y = 0; y < scene.h; y += TILE * 2) ctx.fillRect(0, y, scene.w, 1);

        for (const p of scene.platforms) drawRect(p.x, p.y, p.w, p.h, COLORS.platform, COLORS.platformTop);
        for (const p of scene.passThroughPlatforms)
          drawRect(p.x, p.y, p.w, p.h, "rgba(135,170,255,0.12)", "rgba(185,205,255,0.18)");

        for (const b of scene.boxes) {
          ctx.fillStyle = "rgba(205,182,255,0.18)";
          ctx.fillRect(b.x - 6, b.y - 6, b.w + 12, b.h + 12);
          drawRect(b.x, b.y, b.w, b.h, COLORS.box, "rgba(0,0,0,0.18)");
          ctx.fillStyle = "rgba(20,26,44,0.55)";
          ctx.fillRect(b.x + 10, b.y + 10, 6, 6);
          ctx.fillRect(b.x + b.w - 16, b.y + 10, 6, 6);
        }

        for (const s of scene.shards) {
          if (s.collected) continue;
          const pulse = 0.6 + 0.4 * Math.sin(world.time * 5 + s.x * 0.01);
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r + 2 * pulse, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(169,184,255,0.12)";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = COLORS.shard;
          ctx.fill();
        }

        if (scene.switches.length) {
          for (const sw of scene.switches) {
            const c = sw.pressed ? "rgba(255,180,207,0.75)" : "rgba(255,180,207,0.25)";
            drawRect(sw.x, sw.y, sw.w, sw.h, c, "rgba(255,220,235,0.25)");
          }
        }

        if (scene.gate) {
          const open = scene.gate.open;
          const gx = scene.gate.x;
          const gy = scene.gate.y;
          const gcol = open ? "rgba(126,139,255,0.22)" : "rgba(126,139,255,0.55)";
          drawRect(gx, gy, scene.gate.w, scene.gate.h, gcol, "rgba(220,230,255,0.2)");
          ctx.fillStyle = open ? "rgba(230,235,255,0.9)" : "rgba(230,235,255,0.75)";
          ctx.font = "12px ui-sans-serif, system-ui";
          ctx.fillText(scene.gate.label ?? "门", gx - 6, gy - 10);
        }

        const drawPlayer = (p) => {
          const glow = p.id === "adult" ? "rgba(159,231,255,0.35)" : "rgba(255,210,139,0.35)";
          ctx.fillStyle = glow;
          ctx.fillRect(p.x - 6, p.y - 6, p.w + 12, p.h + 12);
          drawRect(p.x, p.y, p.w, p.h, p.color, "rgba(0,0,0,0.18)");
          ctx.fillStyle = "rgba(10,14,26,0.7)";
          const eyeX = p.facing > 0 ? p.x + p.w - 8 : p.x + 4;
          ctx.fillRect(eyeX, p.y + 11, 3, 3);
          ctx.fillStyle = "rgba(230,235,255,0.9)";
          ctx.font = "12px ui-sans-serif, system-ui";
          ctx.fillText(p.name, p.x - 8, p.y - 10);
        };

        const drawDog = () => {
          ctx.fillStyle = "rgba(197,199,216,0.18)";
          ctx.fillRect(dog.x - 6, dog.y - 6, dog.w + 12, dog.h + 12);
          drawRect(dog.x, dog.y, dog.w, dog.h, COLORS.dog, "rgba(0,0,0,0.16)");
          ctx.fillStyle = "rgba(20,26,44,0.6)";
          ctx.fillRect(dog.x + 6, dog.y + 6, 3, 3);
          ctx.fillStyle = "rgba(230,235,255,0.86)";
          ctx.font = "12px ui-sans-serif, system-ui";
          ctx.fillText("小狗", dog.x - 4, dog.y - 10);
        };

        drawDog();
        drawPlayer(adult);
        drawPlayer(child);

        if (scene.id === "playground") {
          const x = 30 + cam.x;
          const y = 30 + cam.y;
          const w = 220;
          const h = 10;
          ctx.fillStyle = "rgba(10,14,26,0.55)";
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = "rgba(255,155,215,0.8)";
          ctx.fillRect(x, y, w * world.reconcile.progress, h);
          ctx.strokeStyle = "rgba(230,235,255,0.2)";
          ctx.strokeRect(x, y, w, h);
          ctx.fillStyle = "rgba(230,235,255,0.85)";
          ctx.font = "12px ui-sans-serif, system-ui";
          ctx.fillText("误会松动", x, y - 8);
        }

        if (world.chapterEnded) {
          ctx.fillStyle = "rgba(0,0,0,0.5)";
          ctx.fillRect(cam.x, cam.y, canvas.width, canvas.height);
          ctx.fillStyle = "rgba(230,235,255,0.95)";
          ctx.font = "28px ui-sans-serif, system-ui";
          ctx.fillText("第一章结束：回忆与误会", cam.x + 60, cam.y + 160);
          ctx.font = "15px ui-sans-serif, system-ui";
          ctx.fillStyle = "rgba(230,235,255,0.8)";
          ctx.fillText("你们收集了旧日的气味与声音，也把裂缝带到了更明亮的地方。", cam.x + 60, cam.y + 198);
          ctx.fillText("按空格返回开头（可重玩第一章）", cam.x + 60, cam.y + 230);
        }

        ctx.restore();
      };

      const handleGlobalInputs = () => {
        if (input.pressed("Tab") && !world.chapterEnded) {
          world.ui.inventoryOpen = !world.ui.inventoryOpen;
          syncInventoryUI();
          if (audio) audio.beep(world.ui.inventoryOpen ? 520 : 440, 0.05, 0.02);
        }
        if (dialogueState.active && !world.ui.inventoryOpen && input.pressed("Space")) advanceDialogue();
        if (world.chapterEnded && input.pressed("Space")) {
          world.ui.inventoryOpen = false;
          ui.inventoryWrap.style.display = "none";
          world.ui.cursorAdult.x = 0;
          world.ui.cursorAdult.y = 0;
          world.ui.cursorChild.x = INV_W - 1;
          world.ui.cursorChild.y = INV_H - 1;
          world.ui.focusAdult = "bag";
          world.ui.focusChild = "bag";
          world.ui.equipCursorAdult.x = 0;
          world.ui.equipCursorAdult.y = 0;
          world.ui.equipCursorChild.x = 0;
          world.ui.equipCursorChild.y = 0;
          world.ui.handAdult = null;
          world.ui.handChild = null;
          for (let i = 0; i < world.inventory.slots.length; i++) world.inventory.slots[i] = null;
          world.inventory.seeded = false;
          for (const s of SCENES) {
            for (const shard of s.shards) shard.collected = false;
            for (const t of s.triggers) t.fired = false;
            if (s.gate) s.gate.open = false;
            for (const sw of s.switches) sw.pressed = false;
            for (const b of s.boxes) {
              b.x = b.spawnX;
              b.y = b.spawnY;
              b.vx = 0;
              b.vy = 0;
              b.grounded = false;
            }
          }
          resetForScene("home");
        }
      };

      const resize = () => {
        const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
        const w = Math.floor(window.innerWidth * dpr);
        const h = Math.floor(window.innerHeight * dpr);
        canvas.width = w;
        canvas.height = h;
      };

      window.addEventListener("resize", resize);
      resize();

      const tick = (t) => {
        const dt = clamp((t - world.timeMs) / 1000, 0, 1 / 20);
        world.timeMs = t;
        world.time += dt;

        handleGlobalInputs();

        applyEquipmentStats(adult);
        applyEquipmentStats(child);

        if (world.ui.inventoryOpen) {
          updateInventoryInputs();
          syncStatusUI();
          syncInventoryUI();
          renderScene();
          pressed.clear();
          requestAnimationFrame(tick);
          return;
        }

        if (input.pressed("KeyE")) {
          if (!usePotion(adult, false)) showToast(adult.hp >= adult.maxHp ? "生命已满。" : "没有药剂。", 420);
        }
        if (input.pressed("Comma")) {
          if (!usePotion(child, false)) showToast(child.hp >= child.maxHp ? "生命已满。" : "没有药剂。", 420);
        }

        updatePlayer(adult, dt);
        updatePlayer(child, dt);
        resolvePlayerVsBoxes(adult, dt);
        resolvePlayerVsBoxes(child, dt);
        updateDog(dt);
        updateBoxes(dt);
        resolvePlayerVsBoxes(adult, dt);
        resolvePlayerVsBoxes(child, dt);

        updateShards();
        updateTriggers();
        updateSwitches();
        updateReconcile(dt);
        updateGateAndExits(dt);
        updateObjectiveToasts();
        updateCamera(dt);
        syncStatusUI();
        syncInventoryUI();

        renderScene();
        pressed.clear();
        requestAnimationFrame(tick);
      };

      resetForScene("home");
      world.timeMs = nowMs();
      requestAnimationFrame(tick);

      showToast("第一章原型已启动：先在家收集3个记忆碎片。", 1200);
