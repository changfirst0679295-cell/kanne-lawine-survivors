import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTER_LIST } from '../../shared/config/characters.js';
import { CUTSCENES } from '../../shared/config/cutscenes.js';
import { QUICK_PERK_POOL, SKILL_LIST } from '../../shared/config/skills.js';
import { STAGES } from '../../shared/config/stages.js';
import { STAT_LIST } from '../../shared/config/stats.js';
import {
  EN_CHARACTERS,
  EN_CUTSCENES,
  EN_QUICK_PERKS,
  EN_SKILLS,
  EN_STAGES,
  EN_STATS,
  getCanvasText,
  getCutsceneText,
  getLocale,
  getUiStrings,
  localizeBanner,
  localizeHint,
  onLocaleChange,
  setLocale,
  toggleLocale,
  type CanvasTextKey,
} from '../i18n.js';

const CJK_RE = /[\u4E00-\u9FFF]/;
const KANA_RE = /[\u3040-\u309F\u30A1-\u30FA\u30FC-\u30FF]/;

function assertPureEnglish(text: string, label: string): void {
  assert.ok(text.trim().length > 0, `${label} must be non-empty`);
  assert.equal(CJK_RE.test(text), false, `${label} must not contain CJK chars: ${text}`);
  assert.equal(KANA_RE.test(text), false, `${label} must not contain Japanese kana: ${text}`);
}

test('all characters, skills (Lv.1-8), quick perks, and stats have complete English translations', () => {
  for (const ch of CHARACTER_LIST) {
    const en = EN_CHARACTERS[ch.id];
    assert.ok(en, `Missing EN_CHARACTERS.${ch.id}`);
    assertPureEnglish(en.name, `character.${ch.id}.name`);
    assertPureEnglish(en.title, `character.${ch.id}.title`);
    assertPureEnglish(en.passiveName, `character.${ch.id}.passiveName`);
    assertPureEnglish(en.passiveDesc, `character.${ch.id}.passiveDesc`);
  }

  for (const sk of SKILL_LIST) {
    const en = EN_SKILLS[sk.id];
    assert.ok(en, `Missing EN_SKILLS.${sk.id}`);
    assertPureEnglish(en.name, `skill.${sk.id}.name`);
    assertPureEnglish(en.subtitle, `skill.${sk.id}.subtitle`);
    assertPureEnglish(en.description, `skill.${sk.id}.description`);
    assert.equal(
      en.levelSummaries.length,
      sk.levels.length,
      `skill.${sk.id}.levelSummaries length must match ${sk.levels.length}`,
    );
    en.levelSummaries.forEach((s, i) => assertPureEnglish(s, `skill.${sk.id}.lv${i + 1}`));
  }

  for (const qp of QUICK_PERK_POOL) {
    const en = EN_QUICK_PERKS[qp.id];
    assert.ok(en, `Missing EN_QUICK_PERKS.${qp.id}`);
    assertPureEnglish(en.name, `quickPerk.${qp.id}.name`);
    assertPureEnglish(en.desc, `quickPerk.${qp.id}.desc`);
  }

  for (const st of STAT_LIST) {
    const en = EN_STATS[st.id];
    assert.ok(en, `Missing EN_STATS.${st.id}`);
    assertPureEnglish(en.name, `stat.${st.id}.name`);
    assertPureEnglish(en.shortDesc, `stat.${st.id}.shortDesc`);
    assertPureEnglish(en.perRankLabel, `stat.${st.id}.perRankLabel`);
  }
});

test('all 10 stages, wave banners, bosses, and tutorial hints have complete English translations', () => {
  assert.equal(Object.keys(STAGES).length, 10, 'Campaign should have all 10 stages');
  for (const stage of Object.values(STAGES)) {
    const en = EN_STAGES[stage.id];
    assert.ok(en, `Missing EN_STAGES.${stage.id}`);
    assertPureEnglish(en.name, `stage.${stage.id}.name`);
    assertPureEnglish(en.subtitle, `stage.${stage.id}.subtitle`);

    if (stage.boss) {
      assertPureEnglish(en.bossName ?? '', `stage.${stage.id}.bossName`);
      assertPureEnglish(en.bossTitle ?? '', `stage.${stage.id}.bossTitle`);
    }

    assert.equal(en.waves.length, stage.waves.length, `stage.${stage.id}.waves count mismatch`);
    for (const w of stage.waves) {
      const translated = localizeBanner(stage.id, w.bannerTitle, w.bannerSubtitle, 'en');
      assertPureEnglish(translated.title, `stage.${stage.id}.wave.title`);
      assertPureEnglish(translated.subtitle, `stage.${stage.id}.wave.subtitle`);
    }

    const hints = stage.tutorialHints ?? [];
    assert.equal(en.tutorialHints.length, hints.length, `stage.${stage.id}.tutorialHints count mismatch`);
    for (const h of hints) {
      const translated = localizeHint(stage.id, h.text, 'en');
      assertPureEnglish(translated, `stage.${stage.id}.hint`);
    }
  }
});

test('all 19 cutscenes and every dialogue node have complete English translations', () => {
  assert.equal(Object.keys(CUTSCENES).length, 19, 'Campaign should have all 19 cutscenes');
  for (const script of Object.values(CUTSCENES)) {
    assert.ok(EN_CUTSCENES[script.id], `Missing EN_CUTSCENES.${script.id}`);
    for (const nodeId of Object.keys(script.nodes)) {
      const en = getCutsceneText(script.id, nodeId, 'en');
      assert.ok(en, `Missing cutscene text ${script.id}.${nodeId}`);
      assertPureEnglish(en.title, `cutscene.${script.id}.title`);
      assertPureEnglish(en.speakerName, `cutscene.${script.id}.${nodeId}.speakerName`);
      assertPureEnglish(en.text, `cutscene.${script.id}.${nodeId}.text`);
    }
  }
});

test('all dynamic engine banners, canvas texts, and UI strings translate cleanly to English', () => {
  const sampleBanners: Array<[string, string, string]> = [
    ['stage_1_courtyard', '★ 時間到・關卡過關！', '正在自動回收場上殘留魔力結晶……'],
    ['stage_4_aqueduct', '🌊 古老水閘開啟・水渠漲潮！', '全遺跡漫水 12 秒 — 水系強化＆敵人全面潮濕！'],
    ['stage_4_aqueduct', '⚠ BOSS 降臨 — 古代水道巨獸！', '盤踞地下水道深處的古獸（引導衝撞石牆可造成破防暈眩！）'],
    ['stage_8_frost_ruins', '⚠ BOSS 降臨 — 霜鎧古龍！', '蒼藍冰原守護古龍（小心冰翼突襲與召喚魔物潮，蓄力時優先擊碎雙冰核！）'],
    ['stage_8_frost_ruins', '★ 討伐成功 — 霜鎧古龍 擊破！', '爆出巨額魔力結晶（+4600 XP・額外 +1 SP / +1 AP）— 全圖吸收升級中！'],
    ['stage_8_frost_ruins', '✦ 擊碎 1/2 冰核！古龍護盾龜裂（55% → 25%）！', '再擊碎第 2 核即可完全斷招並解凍活水！'],
    ['stage_8_frost_ruins', '⚡ 霜鎧古龍・第 2 階段！霜鎧護盾與魔物軍勢！', '古龍減傷 25%、召喚大量魔物並加速翼襲突擊！'],
    ['stage_4_aqueduct', '⚡ 古代水道巨獸・第 2 階段！展開水壓護膜！', '減傷 20% 並召喚水道幽靈 — 引導衝鋒撞牆可擊碎護膜！'],
    ['stage_8_frost_ruins', '🔥 霜鎧古龍・極寒暴走！攻速移速全面激增！', '解鎖 14 向極寒星環、高速連段翼襲與暴走魔物潮！'],
    ['stage_4_aqueduct', '🔥 最終過載・第 3 階段！全周水壓彈幕解鎖！', '水壓護膜強化至 25% 且攻擊全面加速 — 抓準破防做最後一擊！'],
    ['stage_8_frost_ruins', '★ 雙冰核全碎！古龍斷招並破防 1.6 秒！', '大招完全中斷且活水解凍 — 把握破防反擊（+35% 傷）！'],
    ['stage_8_frost_ruins', '✦ 單核反噬！大招削弱、古龍失衡破防 0.85 秒！', '閃避殘餘極寒冰爆並抓準短暫破綻輸出！'],
    ['stage_8_frost_ruins', '❄ 極寒大招爆發！雙層極寒彈幕與連環冰爆！', '未能擊碎冰核 — 全力閃避雙重星環與封位冰霜帶！'],
    ['stage_4_aqueduct', '★ 巨獸撞牆碎甲！暈眩 1.8 秒！', '水壓護膜破碎！把握短暫破防窗口輸出 +45% 傷害！'],
    ['stage_8_frost_ruins', '❄ 霜鎧古龍蓄力詠唱！一處地熱泉已被凍封！', '快擊碎 2 顆魔力冰核斷招（同時召喚護衛魔物干擾）！'],
    ['stage_4_aqueduct', '⚠ 魔力枯竭（50%）！', '久戰耗損魔力！移速 -50%、冷卻 ×2、受擊傷害 ×2！'],
    ['stage_4_aqueduct', '⚠ 魔力枯竭（75%）！', '移速 -75%、冷卻 ×4、受擊傷害 ×4——60 秒後將力竭癱瘓！'],
    ['stage_8_frost_ruins', '✖ 魔力耗盡・力竭癱瘓！', '已無力移動與施放魔法，防禦結界徹底消散！'],
    ['stage_10_broken_barrier', '⚠ BOSS 降臨 — 利希塔！', '奉命牽制的大地魔導士（純粹魔導決戰！先擊破土黃色大地防護罩才能傷及本體，善用岩壁在無水絕境撐下去！）'],
    ['stage_10_broken_barrier', '★ 蒼白結界破碎！傾盆大雨傾瀉而下！', '「結界竟然被打破了……！？」— 全谷積水暴漲，暴雨解放可一舉沖碎岩盾與岩壁！'],
    ['stage_10_broken_barrier', '🔥 利希塔・焦躁狂攻！', '土黃護盾重築、裂谷十字地裂與岩牆襲來——趁暴雨一次轟碎他的防線！'],
    ['stage_10_broken_barrier', '★ 大地防護罩粉碎・大招中斷！', '岩盾碎裂且暈眩 1.8 秒 — 把握本體破防窗口全力輸出！'],
    ['stage_10_broken_barrier', '✦ 土黃防護罩擊破！暴雨破防！', '大雨中護盾不再循環重築 — 趁現在對本體傾瀉火力！'],
    ['stage_10_broken_barrier', '✦ 土黃防護罩擊破！本體暴露破防！', '護盾將於數秒後重聚 — 趁現在對本體傾瀉火力！'],
    ['stage_10_broken_barrier', '🌧 結界外的雨依舊劈啪作響……', '暴雨正猛烈敲打著天幕之外，但乾涸的石谷裡依舊滴水未落。'],
    ['stage_10_broken_barrier', '★ 討伐成功 — 利希塔 擊破！', '爆出巨額魔力結晶（+6000 XP・額外 +1 SP / +1 AP）— 全圖吸收升級中！'],
  ];

  for (const [stageId, title, subtitle] of sampleBanners) {
    const out = localizeBanner(stageId, title, subtitle, 'en');
    assertPureEnglish(out.title, `banner.title(${title})`);
    assertPureEnglish(out.subtitle, `banner.subtitle(${title})`);
  }

  const canvasKeys: CanvasTextKey[] = [
    'freeze',
    'shatter',
    'core_shattered',
    'barrier_block',
    'supply_rush',
    'guard_break',
    'vent_frozen',
    'downed',
    'revive',
    'paralyzed',
  ];
  for (const k of canvasKeys) {
    assertPureEnglish(getCanvasText(k, 42, 'en'), `canvas.${k}`);
  }

  const ui = getUiStrings('en');
  assertPureEnglish(ui.titleEditionTag, 'ui.titleEditionTag');
  assertPureEnglish(ui.titlePracticeTag, 'ui.titlePracticeTag');
  assertPureEnglish(ui.titleLogoMain, 'ui.titleLogoMain');
  assertPureEnglish(ui.titleLogoSub, 'ui.titleLogoSub');
  assertPureEnglish(ui.titleTagline, 'ui.titleTagline');
  assertPureEnglish(ui.titlePillSynergy, 'ui.titlePillSynergy');
  assertPureEnglish(ui.titlePillStory, 'ui.titlePillStory');
  assertPureEnglish(ui.titlePillCoop, 'ui.titlePillCoop');
  assertPureEnglish(ui.titleStartSoloBtn, 'ui.titleStartSoloBtn');
  assertPureEnglish(ui.titleCoopBtn, 'ui.titleCoopBtn');
  assertPureEnglish(ui.titleGuideBtn, 'ui.titleGuideBtn');
  assertPureEnglish(ui.titleMusicPrompt, 'ui.titleMusicPrompt');
  assertPureEnglish(ui.titleMusicPlaying, 'ui.titleMusicPlaying');
  assertPureEnglish(ui.titleMusicMuted, 'ui.titleMusicMuted');
  assertPureEnglish(ui.titleFooterHint, 'ui.titleFooterHint');
  assertPureEnglish(ui.lobbyBackTitleBtn, 'ui.lobbyBackTitleBtn');
  assertPureEnglish(ui.lobbyGuideBtn, 'ui.lobbyGuideBtn');
  assertPureEnglish(ui.guideModalTitle, 'ui.guideModalTitle');
  assertPureEnglish(ui.guideModalSub, 'ui.guideModalSub');
  assertPureEnglish(ui.guideControlsTitle, 'ui.guideControlsTitle');
  assertPureEnglish(ui.guideControlsBodyHtml, 'ui.guideControlsBodyHtml');
  assertPureEnglish(ui.guideSynergyTitle, 'ui.guideSynergyTitle');
  assertPureEnglish(ui.guideSynergyKanneHtml, 'ui.guideSynergyKanneHtml');
  assertPureEnglish(ui.guideSynergyLawineHtml, 'ui.guideSynergyLawineHtml');
  assertPureEnglish(ui.guideCoopTitle, 'ui.guideCoopTitle');
  assertPureEnglish(ui.guideCoopBodyHtml, 'ui.guideCoopBodyHtml');
  assertPureEnglish(ui.guideBossTitle, 'ui.guideBossTitle');
  assertPureEnglish(ui.guideBossBodyHtml, 'ui.guideBossBodyHtml');
  assertPureEnglish(ui.guideCloseBtn, 'ui.guideCloseBtn');
  assertPureEnglish(ui.guideEnterLobbyBtn, 'ui.guideEnterLobbyBtn');
  assertPureEnglish(ui.lobbyTitle, 'ui.lobbyTitle');
  assertPureEnglish(ui.practiceStageLabel, 'ui.practiceStageLabel');
  assertPureEnglish(ui.practiceStageHint, 'ui.practiceStageHint');
  assertPureEnglish(ui.practiceStageOption(10, 'Äußerst · Parched Stone Gorge', 17, 25, 25), 'ui.practiceStageOption');
  assertPureEnglish(ui.practiceRoomNotice(10, 'Äußerst · Parched Stone Gorge', 17, 25, 25), 'ui.practiceRoomNotice');
  assertPureEnglish(ui.coopModalTitle, 'ui.coopModalTitle');
  assertPureEnglish(ui.coopCreateBtn, 'ui.coopCreateBtn');
  assertPureEnglish(ui.coopJoinBtn, 'ui.coopJoinBtn');
  assertPureEnglish(ui.coopRoomBannerTitle, 'ui.coopRoomBannerTitle');
  assertPureEnglish(ui.coopReadyStatus(1, 2), 'ui.coopReadyStatus');
  assertPureEnglish(ui.coopHudReviving(50), 'ui.coopHudReviving');
  assertPureEnglish(ui.coopErrorByCode('INVALID_PASSCODE'), 'ui.coopErrorByCode.INVALID_PASSCODE');
  assertPureEnglish(ui.coopErrorByCode('RATE_LIMITED', 30), 'ui.coopErrorByCode.RATE_LIMITED');
  assertPureEnglish(ui.coopErrorByCode('ROOM_NOT_FOUND'), 'ui.coopErrorByCode.ROOM_NOT_FOUND');
  assertPureEnglish(ui.prepTitle, 'ui.prepTitle');
  assertPureEnglish(ui.audioTitle, 'ui.audioTitle');
  assertPureEnglish(ui.audioMuteBtn, 'ui.audioMuteBtn');
  assertPureEnglish(ui.audioUnmuteBtn, 'ui.audioUnmuteBtn');
  assertPureEnglish(ui.audioBgmLabel, 'ui.audioBgmLabel');
  assertPureEnglish(ui.audioSfxLabel, 'ui.audioSfxLabel');
  assertPureEnglish(ui.prepBountyPill(4600), 'ui.prepBountyPill');
  assertPureEnglish(ui.prepDepartBtn('Azure Frost Ruins'), 'ui.prepDepartBtn');
  assertPureEnglish(ui.hudWaterActive(30), 'ui.hudWaterActive');
  assertPureEnglish(ui.hudTorrentialKanne, 'ui.hudTorrentialKanne');
  assertPureEnglish(ui.hudTorrentialLawine, 'ui.hudTorrentialLawine');
  assertPureEnglish(ui.hudRainstormBadge, 'ui.hudRainstormBadge');
  assertPureEnglish(ui.hudBossShieldLabel(2200, 2600), 'ui.hudBossShieldLabel');
  assertPureEnglish(ui.hudBossShieldBroken, 'ui.hudBossShieldBroken');
  assertPureEnglish(ui.hudBossChannelOne('4.2'), 'ui.hudBossChannelOne');
  assertPureEnglish(ui.hudBossEarthBastion('2.4'), 'ui.hudBossEarthBastion');
  assertPureEnglish(ui.hudBossPhase2Earth, 'ui.hudBossPhase2Earth');
  assertPureEnglish(ui.hudBossPhase3Earth, 'ui.hudBossPhase3Earth');
  assertPureEnglish(ui.endVictoryTitle, 'ui.endVictoryTitle');
  assertPureEnglish(ui.endFinaleKicker, 'ui.endFinaleKicker');
  assertPureEnglish(ui.endSoloBadge, 'ui.endSoloBadge');
  assertPureEnglish(ui.endCoopBadge, 'ui.endCoopBadge');
  assertPureEnglish(ui.endViewSceneBtn, 'ui.endViewSceneBtn');
  assertPureEnglish(ui.endShowSummaryBtn, 'ui.endShowSummaryBtn');
  ui.endJourneySteps.forEach((st, idx) => assertPureEnglish(st, `ui.endJourneySteps[${idx}]`));
  assertPureEnglish(ui.endQuoteKanne, 'ui.endQuoteKanne');
  assertPureEnglish(ui.endQuoteLawine, 'ui.endQuoteLawine');
  assertPureEnglish(ui.endQuoteCoop('Alice', 'Bob'), 'ui.endQuoteCoop');
  assertPureEnglish(ui.endCreditsLine, 'ui.endCreditsLine');
  assertPureEnglish(ui.endVictorySub('Kanne'), 'ui.endVictorySub');
  assertPureEnglish(ui.endDefeatEarthSub('Shattered Barrier · Rainstorm Gorge', 62), 'ui.endDefeatEarthSub');
  assertPureEnglish(ui.endDefeatFrostSub('Azure Frost Ruins', 55), 'ui.endDefeatFrostSub');
});

test('locale switching notifies listeners and toggles cleanly', () => {
  setLocale('zh-TW');
  assert.equal(getLocale(), 'zh-TW');
  const seen: string[] = [];
  const off = onLocaleChange((loc) => seen.push(loc));
  assert.equal(toggleLocale(), 'en');
  assert.equal(getLocale(), 'en');
  assert.equal(toggleLocale(), 'zh-TW');
  assert.deepEqual(seen, ['en', 'zh-TW']);
  off();
});
