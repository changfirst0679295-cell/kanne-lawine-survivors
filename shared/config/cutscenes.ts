import type { CutsceneScript } from '../types.js';

/**
 * Branching-ready cutscene node graph.
 * Choices can set `storyFlags` and branch `nextNodeId`, laying the foundation
 * for multi-route progression across future stages.
 */
export const CUTSCENES: Record<string, CutsceneScript> = {
  intro_academy: {
    id: 'intro_academy',
    title: '序幕：考前的庭院特訓',
    startNodeId: 'n1',
    nodes: {
      n1: {
        id: 'n1',
        speaker: 'lawine',
        speakerName: '拉比涅',
        leftMood: 'flustered',
        rightMood: 'angry',
        activeSide: 'right',
        text: '喂，康涅！一級魔法使測驗下個月就要到了，妳還在庭院邊發什麼呆啊！',
        nextNodeId: 'n2',
      },
      n2: {
        id: 'n2',
        speaker: 'kanne',
        speakerName: '康涅',
        leftMood: 'flustered',
        rightMood: 'angry',
        activeSide: 'left',
        text: '嗚、可是演習場一下子放出那麼多練習魔偶，看起來真的很可怕嘛……！',
        nextNodeId: 'n3',
      },
      n3: {
        id: 'n3',
        speaker: 'lawine',
        speakerName: '拉比涅',
        leftMood: 'flustered',
        rightMood: 'neutral',
        activeSide: 'right',
        text: '少囉嗦！庭院正中央不是有座大噴水池嗎？有水源的地方，妳的操水魔法跟我的結冰魔法根本所向無敵吧。',
        nextNodeId: 'n4',
      },
      n4: {
        id: 'n4',
        speaker: 'kanne',
        speakerName: '康涅',
        leftMood: 'smile',
        rightMood: 'smile',
        activeSide: 'left',
        text: '嘿嘿，也是呢！只要別被逼進角落、靠著噴水池和石柱拉開距離——好，我上了！',
        nextNodeId: null,
      },
    },
  },

  clear_tutorial: {
    id: 'clear_tutorial',
    title: '幕間：熱身結束與分歧對話',
    startNodeId: 'c1',
    nodes: {
      c1: {
        id: 'c1',
        speaker: 'kanne',
        speakerName: '康涅',
        leftMood: 'smile',
        rightMood: 'neutral',
        activeSide: 'left',
        text: '呼……呼……撐過來了！剛剛那隻大魔偶倒下的時候，我都以為魔力要見底了！',
        nextNodeId: 'c2',
      },
      c2: {
        id: 'c2',
        speaker: 'lawine',
        speakerName: '拉比涅',
        leftMood: 'neutral',
        rightMood: 'angry',
        activeSide: 'right',
        text: '哼，這點程度才只是學校的暖身演習而已。接下來天色暗了，老師還安排了加時實戰——妳現在感覺怎麼樣？',
        choices: [
          {
            id: 'bold',
            label: '「已經抓到訣竅了！下一場就看我大顯身手吧！」',
            nextNodeId: 'c3_bold',
            setFlags: { tutorial_stance: 'bold' },
          },
          {
            id: 'cautious',
            label: '「其實腳還在抖……先回整備室好好強化魔力吧！」',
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
        text: '哦？口氣變挺大的嘛笨蛋康涅！那可別光說不練，先把剛剛賺到的魔力點數跟新術式整備好，我等著看妳的表現！',
        nextNodeId: 'c4',
      },
      c3_cautious: {
        id: 'c3_cautious',
        speaker: 'lawine',
        speakerName: '拉比涅',
        leftMood: 'flustered',
        rightMood: 'smile',
        activeSide: 'right',
        text: '真是的，平時膽子這麼小……不過懂得冷靜整備這點倒是挺明智的。走吧，趁加時試煉前把技能跟屬性一次補強！',
        nextNodeId: 'c4',
      },
      c4: {
        id: 'c4',
        speaker: 'kanne',
        speakerName: '康涅',
        leftMood: 'smile',
        rightMood: 'neutral',
        activeSide: 'left',
        text: '嗯！進入整備室分配技能點（SP）跟屬性點（AP），準備好了就出發！',
        nextNodeId: null,
      },
    },
  },

  clear_ex: {
    id: 'clear_ex',
    title: '幕間：邁向一級魔法使第一考場',
    startNodeId: 'e1',
    nodes: {
      e1: {
        id: 'e1',
        speaker: 'lawine',
        speakerName: '拉比涅',
        leftMood: 'smile',
        rightMood: 'smile',
        activeSide: 'right',
        text: '黃昏加時試煉也撐過去了。以我們現在的默契和實力，就算踏進第一次測驗的結界森林也沒問題了吧。',
        nextNodeId: 'e2',
      },
      e2: {
        id: 'e2',
        speaker: 'kanne',
        speakerName: '康涅',
        leftMood: 'smile',
        rightMood: 'neutral',
        activeSide: 'left',
        text: '只要我們兩個一起，就算碰到再厲害的對手也不會輸的！（下一站：《第一考場・森林河畔》與雙人連線篇，敬請期待！）',
        nextNodeId: null,
      },
    },
  },
};
