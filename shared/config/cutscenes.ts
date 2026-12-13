import type { CutsceneScript } from '../types.js';

/**
 * Branching-ready cutscene node graph.
 * Story arc begins firmly in their Magic School student days — slowly training
 * through school drills, graduation & lower-class certifications toward the
 * distant endgame goal of the First-Class Mage Exam.
 */
export const CUTSCENES: Record<string, CutsceneScript> = {
  intro_academy: {
    id: 'intro_academy',
    title: '序幕：魔法學校的庭院實技課',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'lawine',
        speakerName: '拉比涅',
        leftMood: 'flustered',
        rightMood: 'neutral',
        activeSide: 'right',
        text: '喂，康涅。連魔法學校最基礎的庭院實技課都想溜走，妳還想不想拿學分畢業啊？',
        nextNodeId: 'n2',
      },
      n2: {
        id: 'n2',
        speaker: 'kanne',
        speakerName: '康涅',
        leftMood: 'flustered',
        rightMood: 'neutral',
        activeSide: 'left',
        text: '好痛、好痛！拉比涅妳別扯我頭髮啦！可是老師一口氣放出這麼多練習魔偶，真的很嚇人嘛……！',
        nextNodeId: 'n3',
      },
      n3: {
        id: 'n3',
        speaker: 'lawine',
        speakerName: '拉比涅',
        leftMood: 'flustered',
        rightMood: 'angry',
        activeSide: 'right',
        text: '少囉嗦。在學生階段連這種基礎演習都撐不過，以後怎麼去考取正式魔法使資格？更別提妳上次作夢喊著「總有一天要挑戰一級魔法使測驗」了。',
        nextNodeId: 'n4',
      },
      n4: {
        id: 'n4',
        speaker: 'lawine',
        speakerName: '拉比涅',
        leftMood: 'neutral',
        rightMood: 'neutral',
        activeSide: 'right',
        text: '睜大眼睛看清楚——庭院正中央有座大噴水池。好好利用水源和石柱，先把今天的基礎實技課撐過去吧。',
        nextNodeId: 'n5',
      },
      n5: {
        id: 'n5',
        speaker: 'kanne',
        speakerName: '康涅',
        leftMood: 'smile',
        rightMood: 'smile',
        activeSide: 'left',
        text: '唔……說得也是！成為厲害的魔法使本來就得一步一步鍛鍊——好，先從這堂課開始加油！',
        nextNodeId: null,
      },
    },
  },

  clear_tutorial: {
    id: 'clear_tutorial',
    title: '幕間：基礎實技合格與傍晚補課',
    startNodeId: 'c1',
    nodes: {
      c1: {
        id: 'c1',
        speaker: 'kanne',
        speakerName: '康涅',
        leftMood: 'smile',
        rightMood: 'neutral',
        activeSide: 'left',
        text: '呼……呼……太好了！老師的基礎庭院演習終於撐過去了！剛才那隻大木偶倒下時，我都以為魔力要見底了！',
        nextNodeId: 'c2',
      },
      c2: {
        id: 'c2',
        speaker: 'lawine',
        speakerName: '拉比涅',
        leftMood: 'neutral',
        rightMood: 'neutral',
        activeSide: 'right',
        text: '別太得意，這還只是學校裡最入門的熱身課而已。離畢業、考取低階資格，再到未來遙遠的一級魔法使測驗，還有很長一段修煉路呢。傍晚還有加時複習課——妳現在感覺怎麼樣？',
        choices: [
          {
            id: 'bold',
            label: '「好像抓到一點訣竅了！趁手感正好，再多練一場！」',
            nextNodeId: 'c3_bold',
            setFlags: { tutorial_stance: 'bold' },
          },
          {
            id: 'cautious',
            label: '「其實腳還在發軟……先回教室整理魔力跟術式吧！」',
            nextNodeId: 'c3_cautious',
            setFlags: { tutorial_stance: 'cautious' },
          },
        ],
      },
      c3_bold: {
        id: 'c3_bold',
        speaker: 'lawine',
        speakerName: '拉比涅',
        leftMood: 'smile',
        rightMood: 'smile',
        activeSide: 'right',
        text: '哦？難得看妳這麼有幹勁嘛，笨蛋康涅。那就先把剛剛課堂領悟的技能點和基礎屬性配置好，別在傍晚複習課出糗了。',
        nextNodeId: 'c4',
      },
      c3_cautious: {
        id: 'c3_cautious',
        speaker: 'lawine',
        speakerName: '拉比涅',
        leftMood: 'flustered',
        rightMood: 'smile',
        activeSide: 'right',
        text: '真是的，膽子還是那麼小……不過剛入門的學徒懂得穩紮穩打倒是沒錯。走吧，先去整備室把新術式跟魔力數值補強。',
        nextNodeId: 'c4',
      },
      c4: {
        id: 'c4',
        speaker: 'kanne',
        speakerName: '康涅',
        leftMood: 'smile',
        rightMood: 'neutral',
        activeSide: 'left',
        text: '嗯！到整備室分配好技能點（SP）跟屬性點（AP），準備好就進行傍晚加時練習！',
        nextNodeId: null,
      },
    },
  },

  clear_ex: {
    id: 'clear_ex',
    title: '幕間：踏出漫長修煉的第一步',
    startNodeId: 'e1',
    nodes: {
      e1: {
        id: 'e1',
        speaker: 'lawine',
        speakerName: '拉比涅',
        leftMood: 'smile',
        rightMood: 'smile',
        activeSide: 'right',
        text: '傍晚的加時實技課也順利過關了。看來妳總算不像剛入學時那樣只會抱頭亂跑了嘛。',
        nextNodeId: 'e2',
      },
      e2: {
        id: 'e2',
        speaker: 'kanne',
        speakerName: '康涅',
        leftMood: 'smile',
        rightMood: 'neutral',
        activeSide: 'left',
        text: '嘿嘿！先從校內實習、考取正式魔法使資格慢慢變強……總有一天，我們一定要一起站上一級魔法使測驗的舞台！（下一章預告：《魔法學校・後山野外實習》，逐步歷練邁向終點！）',
        nextNodeId: null,
      },
    },
  },
};
