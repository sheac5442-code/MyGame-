import { CharacterId } from '../types/game';

export interface TextScenarioContext {
  leadId: CharacterId;
  leadName: string;
  rivalId: CharacterId;
  rivalName: string;
  thirdId: CharacterId;
  thirdName: string;
  epCode: string;
  epTitle: string;
  branchTitle: string;
  memorySummary: string;
}

export interface GroupChatScenarioTemplate {
  id: string;
  situation: string;
  build: (c: TextScenarioContext) => {
    chatTitle: string;
    openingSender: 'lead' | 'rival' | 'third';
    openingText: string;
    bannerPreview: string;
    incomingQueue: Array<{ sender: 'lead' | 'rival' | 'third'; text: string }>;
    replyChoices: Array<{
      id: string;
      label: string;
      tone: 'loyal' | 'shady' | 'boss';
      text: string;
      nextSceneImpactLabel: string;
      followUpMessages: Array<{ sender: 'lead' | 'rival' | 'third'; text: string }>;
      target: 'lead' | 'rival' | 'third';
      friendshipDelta: number;
      rivalryDelta: number;
      cloutDelta: number;
      dramaDelta: number;
    }>;
  };
}

export interface PrivateDmScenarioTemplate {
  id: string;
  situation: string;
  build: (c: TextScenarioContext) => {
    openingText: string;
    followUpIncoming: string;
    replyChoices: Array<{
      id: string;
      label: string;
      tone: 'boss' | 'shady' | 'loyal';
      text: string;
      nextSceneImpactLabel: string;
      followUpReply: string;
      friendshipDelta: number;
      rivalryDelta: number;
      cloutDelta: number;
      dramaDelta: number;
    }>;
  };
}

export interface FeedPostScenarioTemplate {
  id: string;
  stage: 1 | 2 | 3;
  build: (c: TextScenarioContext) => {
    text: string;
    firstComment: string;
    replies: {
      supportive: { replyText: string; reaction: string };
      shady: { replyText: string; reaction: string };
      stir: { replyText: string; reaction: string };
    };
  };
}

export const GROUP_CHAT_SCENARIOS: GroupChatScenarioTemplate[] = [
  {
    id: 'gc_wrong_chat_send',
    situation: 'Castmate accidentally sends a shady text to the main house chat instead of a private DM',
    build: (c) => ({
      chatTitle: `Mansion House Chat · ${c.epCode}`,
      openingSender: 'rival',
      openingText: `Tell me why ${c.leadName} walked outta "${c.branchTitle}" like she invented electricity 🙄 wait... OH SHIT WRONG CHAT`,
      bannerPreview: `${c.rivalName}: ...wait OH SHIT WRONG CHAT`,
      incomingQueue: [
        { sender: 'third', text: `LMAOOOOO TOO LATE I ALREADY SCREENSHOTTED IT 💀📸` },
        { sender: 'lead', text: `Read 2:14 PM. Keep typing, ${c.rivalName}, I’m literally walking up the stairs right now.` },
      ],
      replyChoices: [
        {
          id: 'a', label: `Back ${c.leadName}`, tone: 'loyal',
          text: `If you’re gonna talk crazy about ${c.leadName}, at least check the chat header first 😂`,
          nextSceneImpactLabel: `${c.leadName} brings extra fire alongside you next scene`,
          followUpMessages: [
            { sender: 'lead', text: `Thank you! Sloppy shade is the worst kind of shade.` },
            { sender: 'rival', text: `Y’all are corny as hell—it was a joke!` },
          ],
          target: 'lead', friendshipDelta: 10, rivalryDelta: -5, cloutDelta: 6, dramaDelta: 6,
        },
        {
          id: 'b', label: `Roast ${c.rivalName}'s typo`, tone: 'shady',
          text: `Not you leaving receipts in 4K with your own thumbs 😭 who was that message actually meant for?!`,
          nextSceneImpactLabel: `${c.rivalName} scrambles to hide her secret ally`,
          followUpMessages: [
            { sender: 'third', text: `WAIT YES!! WHO WERE YOU TEXTING, ${c.rivalName.toUpperCase()}?! 👀🔥` },
            { sender: 'rival', text: `Mind your business before I drop YOUR drafts!!` },
          ],
          target: 'rival', friendshipDelta: -7, rivalryDelta: 11, cloutDelta: 9, dramaDelta: 10,
        },
        {
          id: 'c', label: 'Drop one cold line', tone: 'boss',
          text: `Pin that message to the top of the chat. We’ll read it aloud at the next table.`,
          nextSceneImpactLabel: 'Entire house respects your ice-cold executive energy',
          followUpMessages: [
            { sender: 'third', text: `CHILLS!! Literally putting my phone down 👑` },
          ],
          target: 'third', friendshipDelta: 7, rivalryDelta: -2, cloutDelta: 8, dramaDelta: 4,
        },
      ],
    }),
  },
  {
    id: 'gc_left_on_read_meltdown',
    situation: 'Long rant gets ignored and sparks a petty comedy pile-on',
    build: (c) => ({
      chatTitle: `After-Scene Group Chat · ${c.epCode}`,
      openingSender: 'rival',
      openingText: `I’m only saying this ONCE because I am tired of everybody acting brand new after "${c.branchTitle}": certain people in ${c.epTitle} smile in your face at breakfast and switch up before lunch and I’m over it!!`,
      bannerPreview: `${c.rivalName} sent a whole paragraph in the group chat`,
      incomingQueue: [
        { sender: 'third', text: `Ma’am this is a Wendy’s... anybody want iced coffee? 😭☕` },
        { sender: 'lead', text: `All those words and still zero names tagged. Say who you mean or take a nap.` },
      ],
      replyChoices: [
        {
          id: 'a', label: `Cosign ${c.leadName}`, tone: 'loyal',
          text: `Facts—subtweeting inside a four-person group chat is wild. Tag the name, ${c.rivalName}.`,
          nextSceneImpactLabel: `${c.leadName} backs every move you make next scene`,
          followUpMessages: [
            { sender: 'lead', text: `Period! Grown women use @ mentions.` },
            { sender: 'rival', text: `Oh I’ll tag EVERYBODY in person in ten minutes!` },
          ],
          target: 'lead', friendshipDelta: 10, rivalryDelta: -5, cloutDelta: 5, dramaDelta: 6,
        },
        {
          id: 'b', label: 'Reply with a single thumbs up', tone: 'shady',
          text: `👍`,
          nextSceneImpactLabel: `${c.rivalName} loses her mind over the petty reaction`,
          followUpMessages: [
            { sender: 'rival', text: `DON’T YOU DARE THUMBS-UP MY PARAGRAPH!!` },
            { sender: 'third', text: `IM ON THE FLOOR CRYING 💀💀💀` },
          ],
          target: 'rival', friendshipDelta: -6, rivalryDelta: 11, cloutDelta: 10, dramaDelta: 9,
        },
        {
          id: 'c', label: 'Order coffee & ignore drama', tone: 'boss',
          text: `Oat milk latte for me, ${c.thirdName}. Let’s save the speeches for the boardroom.`,
          nextSceneImpactLabel: 'House clocks your unbothered CEO composure',
          followUpMessages: [
            { sender: 'third', text: `Got you boss, coming right up 👑☕` },
          ],
          target: 'third', friendshipDelta: 8, rivalryDelta: -3, cloutDelta: 7, dramaDelta: 2,
        },
      ],
    }),
  },
  {
    id: 'gc_screenshot_drop_chaos',
    situation: 'Someone drops an unexpected screenshot of a deleted comment',
    build: (c) => ({
      chatTitle: `Receipt Drop Chat · ${c.epCode}`,
      openingSender: 'third',
      openingText: `[IMAGE: Screenshot_DeletedPost.png] Look what somebody deleted in 14 seconds flat after "${c.branchTitle}" 👀`,
      bannerPreview: `${c.thirdName} sent a screenshot in the group chat`,
      incomingQueue: [
        { sender: 'rival', text: `WHO gave you my burner comment?! That’s photoshopped as hell!!` },
        { sender: 'lead', text: `Photoshopped with your exact typos and three purple devil emojis? Sure, Jan.` },
      ],
      replyChoices: [
        {
          id: 'a', label: `Praise ${c.leadName}'s read`, tone: 'loyal',
          text: `${c.leadName} just closed the case—nobody else spells "jealous" with two L’s, ${c.rivalName}.`,
          nextSceneImpactLabel: `${c.leadName} rides with you into the next clash`,
          followUpMessages: [
            { sender: 'lead', text: `HAHAHA forensics don’t lie!!` },
            { sender: 'rival', text: `Y’all stay obsessed with my keyboard!!` },
          ],
          target: 'lead', friendshipDelta: 10, rivalryDelta: -5, cloutDelta: 7, dramaDelta: 7,
        },
        {
          id: 'b', label: 'Zoom in on the timestamp', tone: 'shady',
          text: `Hold on—she typed that WHILE sitting two chairs away from us in ${c.epTitle}?! Elite level fake!`,
          nextSceneImpactLabel: `${c.rivalName} fumes as the whole house claps back`,
          followUpMessages: [
            { sender: 'third', text: `NOT TWO CHAIRS AWAY 💀🔥 hall of fame shady!` },
            { sender: 'rival', text: `Keep laughing—see who laughs when votes drop!` },
          ],
          target: 'rival', friendshipDelta: -7, rivalryDelta: 12, cloutDelta: 9, dramaDelta: 10,
        },
        {
          id: 'c', label: 'Save it for the investors', tone: 'boss',
          text: `Archive that screenshot, ${c.thirdName}. Never waste good leverage on a Tuesday text thread.`,
          nextSceneImpactLabel: 'You gain quiet strategic respect across the house',
          followUpMessages: [
            { sender: 'third', text: `Backed up to the cloud, boss 🗂️👑` },
          ],
          target: 'third', friendshipDelta: 7, rivalryDelta: -2, cloutDelta: 8, dramaDelta: 4,
        },
      ],
    }),
  },
  {
    id: 'gc_fridge_food_war',
    situation: 'Hilarious mansion kitchen argument turns into real house tension',
    build: (c) => ({
      chatTitle: `Mansion Kitchen Chat · ${c.epCode}`,
      openingSender: 'lead',
      openingText: `WHO ATE MY LABELED CRAB CAKES OUT THE VIP FRIDGE RIGHT AFTER "${c.branchTitle}"?! IT HAD MY NAME IN SHARPIE!!`,
      bannerPreview: `${c.leadName}: WHO ATE MY LABELED CRAB CAKES?!`,
      incomingQueue: [
        { sender: 'third', text: `Not me, I’m allergic to shellfish AND drama today 😂` },
        { sender: 'rival', text: `Relax, they were sitting there looking lonely—plus you owed me after ${c.epTitle} anyway 💅` },
      ],
      replyChoices: [
        {
          id: 'a', label: `Defend ${c.leadName}'s leftovers`, tone: 'loyal',
          text: `Stealing somebody’s labeled seafood is a felony in this house. Venmo ${c.leadName} right now, ${c.rivalName}!`,
          nextSceneImpactLabel: `${c.leadName} has your back unconditionally next scene`,
          followUpMessages: [
            { sender: 'lead', text: `THANK YOU!! Fifty dollars plus emotional damages!` },
            { sender: 'rival', text: `Fine, I’ll send her two bucks for the tartar sauce 🙄` },
          ],
          target: 'lead', friendshipDelta: 11, rivalryDelta: -5, cloutDelta: 6, dramaDelta: 5,
        },
        {
          id: 'b', label: `Clown ${c.rivalName} for being broke`, tone: 'shady',
          text: `All that boss talk in ${c.epTitle} and you’re sneaking leftovers out the fridge at midnight?! 😂`,
          nextSceneImpactLabel: `${c.rivalName} comes in hot next scene`,
          followUpMessages: [
            { sender: 'third', text: `CRAB CAKE BANDIT EXPOSED 😭🦀` },
            { sender: 'rival', text: `Watch your mouth before I eat YOUR lunch next!` },
          ],
          target: 'rival', friendshipDelta: -6, rivalryDelta: 11, cloutDelta: 9, dramaDelta: 8,
        },
        {
          id: 'c', label: 'Order a chef tray for the house', tone: 'boss',
          text: `Chef’s sending up a fresh seafood tower on my tab. Y’all eat—we got real money to make tonight.`,
          nextSceneImpactLabel: 'House salutes your big-boss generosity',
          followUpMessages: [
            { sender: 'lead', text: `Okay THAT’S why you run the boardroom 👑🦞` },
          ],
          target: 'lead', friendshipDelta: 9, rivalryDelta: -4, cloutDelta: 8, dramaDelta: -1,
        },
      ],
    }),
  },
  {
    id: 'gc_voice_note_chaos',
    situation: 'Voice notes flying back and forth with overlapping reactions',
    build: (c) => ({
      chatTitle: `Late-Night Cast Chat · ${c.epCode}`,
      openingSender: 'third',
      openingText: `[VOICE NOTE 0:18] "Y’all hear that screaming down the east wing?! Somebody’s STILL mad about '${c.branchTitle}'!"`,
      bannerPreview: `${c.thirdName} sent a 0:18 Voice Note`,
      incomingQueue: [
        { sender: 'rival', text: `Nobody’s screaming! My heels echoed in the hallway, stop making up stories for ${c.epTitle}!` },
        { sender: 'lead', text: `[VOICE NOTE 0:06] "Heels don’t yell ‘EVERYBODY IN HERE IS FAKE’, sweetheart 😂"` },
      ],
      replyChoices: [
        {
          id: 'a', label: `Laugh with ${c.leadName}`, tone: 'loyal',
          text: `${c.leadName}’s six-second voice note just won Episode MVP 😭 replay that!`,
          nextSceneImpactLabel: `${c.leadName} stays locked in with you next scene`,
          followUpMessages: [
            { sender: 'lead', text: `Thank you, thank you, I’ll be here all season 🎤` },
            { sender: 'rival', text: `Keep giggling, see what happens at breakfast!` },
          ],
          target: 'lead', friendshipDelta: 10, rivalryDelta: -5, cloutDelta: 6, dramaDelta: 5,
        },
        {
          id: 'b', label: `Expose ${c.rivalName}'s temper`, tone: 'shady',
          text: `The mics in the hallway picked up the whole remix, ${c.rivalName}. Own your tantrum!`,
          nextSceneImpactLabel: `${c.rivalName} targets you directly next scene`,
          followUpMessages: [
            { sender: 'third', text: `WAIT THE HALLWAY MICS WERE HOT?! 💀` },
            { sender: 'rival', text: `Mind your damn lane before I pull YOUR audio!` },
          ],
          target: 'rival', friendshipDelta: -7, rivalryDelta: 12, cloutDelta: 9, dramaDelta: 10,
        },
        {
          id: 'c', label: 'Quiet the chat like a producer', tone: 'boss',
          text: `Get some sleep, ladies—half y’all gonna need your voices tomorrow when the real twist drops.`,
          nextSceneImpactLabel: 'Cast wonders what twist you already know about',
          followUpMessages: [
            { sender: 'third', text: `Wait... WHAT TWIST?! Now nobody’s sleeping!! 👀` },
          ],
          target: 'third', friendshipDelta: 7, rivalryDelta: -2, cloutDelta: 8, dramaDelta: 4,
        },
      ],
    }),
  },
  {
    id: 'gc_sudden_silence_tension',
    situation: 'Cryptic message makes everyone suspicious and stops the chat cold',
    build: (c) => ({
      chatTitle: `VIP Cast Thread · ${c.epCode}`,
      openingSender: 'lead',
      openingText: `Quick question before cameras roll again: who told production about our private conversation after "${c.branchTitle}"?`,
      bannerPreview: `${c.leadName}: Who told production about our private talk?`,
      incomingQueue: [
        { sender: 'third', text: `...read by 3 people. Nobody’s typing?? Oh this is BAD.` },
        { sender: 'rival', text: `Don’t look at my bubble—I wasn’t even in that room during ${c.epTitle}. Check your own besties.` },
      ],
      replyChoices: [
        {
          id: 'a', label: `Stand solid with ${c.leadName}`, tone: 'loyal',
          text: `Wasn’t me, ${c.leadName}. My mouth stays wired shut—let’s narrow down who actually heard us.`,
          nextSceneImpactLabel: `${c.leadName} trusts you completely next scene`,
          followUpMessages: [
            { sender: 'lead', text: `I knew you were solid. Only leaves one suspect.` },
            { sender: 'rival', text: `Careful who you point fingers at without proof.` },
          ],
          target: 'lead', friendshipDelta: 11, rivalryDelta: -6, cloutDelta: 5, dramaDelta: 5,
        },
        {
          id: 'b', label: `Call out ${c.rivalName}'s alibi`, tone: 'shady',
          text: `Funny—you "weren’t in the room" yet you somehow knew exactly which conversation ${c.leadName} meant 🤔`,
          nextSceneImpactLabel: `${c.rivalName} gets caught stumbling over her story`,
          followUpMessages: [
            { sender: 'third', text: `OHHHHH CASE CLOSED!! She slipped!! 🚨` },
            { sender: 'rival', text: `I guessed!! Stop twisting my words!!` },
          ],
          target: 'rival', friendshipDelta: -8, rivalryDelta: 12, cloutDelta: 10, dramaDelta: 11,
        },
        {
          id: 'c', label: 'Change the rules going forward', tone: 'boss',
          text: `Simple rule from now on: phones stay face-down on the table during real business. Problem solved.`,
          nextSceneImpactLabel: 'Everyone falls in line with your house protocol',
          followUpMessages: [
            { sender: 'third', text: `Fair rule. No more snakes in the grass 👑` },
          ],
          target: 'third', friendshipDelta: 7, rivalryDelta: -3, cloutDelta: 8, dramaDelta: 2,
        },
      ],
    }),
  },
];

export const PRIVATE_DM_SCENARIOS: PrivateDmScenarioTemplate[] = [
  {
    id: 'dm_quiet_warning',
    situation: 'Urgent private heads-up before a trap springs',
    build: (c) => ({
      openingText: `Read this fast and don’t look up at ${c.leadName}.`,
      followUpIncoming: `Right after "${c.branchTitle}", I overheard somebody planning to ambush you during ${c.epTitle}. Tell me we’re cool and I’ll tell you who it is.`,
      replyChoices: [
        {
          id: 'deal', label: 'Lock truce & get the name', tone: 'boss',
          text: `We’re good—spill the name and I’ll remember you looked out when votes come up.`,
          nextSceneImpactLabel: `${c.rivalName} feeds you advance intel next scene`,
          followUpReply: `It’s a deal. Watch the doorway when we sit down—don’t let them catch you off guard 🤫`,
          friendshipDelta: 11, rivalryDelta: -6, cloutDelta: 7, dramaDelta: 6,
        },
        {
          id: 'expose', label: 'Call her bluff', tone: 'shady',
          text: `Cute play, ${c.rivalName}. You’re trying to trade fake rumors for immunity—try somebody gullible.`,
          nextSceneImpactLabel: `${c.rivalName} realizes she can’t manipulate you`,
          followUpReply: `Alright, don’t say I didn’t try to warn you when your chair gets hot!`,
          friendshipDelta: -6, rivalryDelta: 10, cloutDelta: 9, dramaDelta: 9,
        },
      ],
    }),
  },
  {
    id: 'dm_awkward_apology',
    situation: 'Unexpectedly sincere text apologizing for crossing a line',
    build: (c) => ({
      openingText: `Okay don’t make this weird—I hate texting stuff like this.`,
      followUpIncoming: `I went too far snapping at you over "${c.branchTitle}". This house gets in everybody’s head, and you didn’t deserve that cheap shot.`,
      replyChoices: [
        {
          id: 'deal', label: 'Accept with grace', tone: 'loyal',
          text: `Respect for saying it straight, ${c.rivalName}. Fresh slate—let’s keep our drama about business, not low blows.`,
          nextSceneImpactLabel: `Tension cools and ${c.rivalName} respects you deeply`,
          followUpReply: `Appreciate you not making me beg 😂 fresh slate locked in.`,
          friendshipDelta: 12, rivalryDelta: -8, cloutDelta: 6, dramaDelta: -3,
        },
        {
          id: 'expose', label: 'Keep receipts cold', tone: 'shady',
          text: `Noted. Just make sure you bring that same polite energy when cameras are rolling in ${c.epTitle}.`,
          nextSceneImpactLabel: `${c.rivalName} stays wary of your sharp memory`,
          followUpReply: `Message received. Ice cold as always.`,
          friendshipDelta: -3, rivalryDelta: 6, cloutDelta: 8, dramaDelta: 5,
        },
      ],
    }),
  },
  {
    id: 'dm_wrong_person_text',
    situation: 'Castmate accidentally DMs the player thinking it is another ally',
    build: (c) => ({
      openingText: `Yo did you pack the backup folder? After "${c.branchTitle}" we gotta move tonight before the boss figures out—`,
      followUpIncoming: `WAIT. DELETE THAT. I meant to tap ${c.thirdName}’s icon!! Forget you saw that!!`,
      replyChoices: [
        {
          id: 'deal', label: 'Demand a cut of whatever is in the folder', tone: 'boss',
          text: `Too late—already saved. Whatever’s in that backup folder, cut me in for 50% or I read it in ${c.epTitle}.`,
          nextSceneImpactLabel: `${c.rivalName} cuts you into her secret side play`,
          followUpReply: `You are ruthless as hell... fine, 50/50. Meet me by the patio in five.`,
          friendshipDelta: 7, rivalryDelta: -3, cloutDelta: 10, dramaDelta: 8,
        },
        {
          id: 'expose', label: 'Send a laughing screenshot back', tone: 'shady',
          text: `[Screenshot saved] Wild how clumsy your thumbs get when you’re sneaking around 😂`,
          nextSceneImpactLabel: `${c.rivalName} panics all through the next scene`,
          followUpReply: `DO NOT POST THAT!! Oh my God I’m dead!!`,
          friendshipDelta: -7, rivalryDelta: 11, cloutDelta: 11, dramaDelta: 11,
        },
      ],
    }),
  },
  {
    id: 'dm_secret_vote_swap',
    situation: 'Late-night strategic barter proposing an unexpected alliance',
    build: (c) => ({
      openingText: `Real talk—nobody expects you and me to ever work together.`,
      followUpIncoming: `That’s exactly why it’ll blow the roof off ${c.epTitle}. You cover me after "${c.branchTitle}" and I’ll hand you ${c.leadName}’s sponsor contact.`,
      replyChoices: [
        {
          id: 'deal', label: 'Seal the secret pact', tone: 'boss',
          text: `Unexpected alliances win seasons. Send the contact card first—then we shake on it.`,
          nextSceneImpactLabel: `${c.rivalName} secretly backs your play next scene`,
          followUpReply: `Sent. Act like we still can’t stand each other downstairs—nobody will see us coming ♟️`,
          friendshipDelta: 11, rivalryDelta: -6, cloutDelta: 8, dramaDelta: 7,
        },
        {
          id: 'expose', label: 'Reject & warn her off', tone: 'shady',
          text: `I don’t trade loyalty for stolen contacts, ${c.rivalName}. Keep my name out of your side deals.`,
          nextSceneImpactLabel: `${c.rivalName} realizes you can’t be bought`,
          followUpReply: `Fine—stay loyal to people who won’t hesitate to cut you!`,
          friendshipDelta: -6, rivalryDelta: 10, cloutDelta: 8, dramaDelta: 8,
        },
      ],
    }),
  },
  {
    id: 'dm_funny_petty_truce',
    situation: 'Hilarious side-eye text bonding over somebody else’s meltdown',
    build: (c) => ({
      openingText: `Okay I know we were just beefing five minutes ago, BUT—`,
      followUpIncoming: `Did you see ${c.thirdName}’s face during "${c.branchTitle}"?! I almost choked on my sparkling water trying not to laugh! 😂`,
      replyChoices: [
        {
          id: 'deal', label: 'Laugh & call a temporary truce', tone: 'loyal',
          text: `STOP 😂 I thought I was the only one who caught that! Temporary truce till after ${c.epTitle}.`,
          nextSceneImpactLabel: `Playful chemistry softens your rivalry with ${c.rivalName}`,
          followUpReply: `Deal! Enemies-to-comedy-duo arc unlocked 😭🥂`,
          friendshipDelta: 10, rivalryDelta: -6, cloutDelta: 6, dramaDelta: 2,
        },
        {
          id: 'expose', label: 'Remind her she’s still on thin ice', tone: 'shady',
          text: `Funny, yes—still doesn’t erase the shade you threw at me ten minutes ago, sis.`,
          nextSceneImpactLabel: `${c.rivalName} knows you stay sharp even while joking`,
          followUpReply: `Fair enough—I’ll laugh by myself then 💅`,
          friendshipDelta: -2, rivalryDelta: 6, cloutDelta: 7, dramaDelta: 5,
        },
      ],
    }),
  },
  {
    id: 'dm_disappearing_message',
    situation: 'Suspicious short message that cuts off abruptly',
    build: (c) => ({
      openingText: `Check your luggage tag before the next scene.`,
      followUpIncoming: `Somebody slipped an anonymous note about "${c.branchTitle}" inside—gotta go, footsteps in the hall.`,
      replyChoices: [
        {
          id: 'deal', label: 'Thank her quietly', tone: 'boss',
          text: `Found it. Good looking out—I owe you one quiet favor.`,
          nextSceneImpactLabel: `${c.rivalName} respects your discretion next scene`,
          followUpReply: `Burn the note. We never texted.`,
          friendshipDelta: 10, rivalryDelta: -5, cloutDelta: 7, dramaDelta: 6,
        },
        {
          id: 'expose', label: 'Accuse her of planting it', tone: 'shady',
          text: `Convenient how you knew EXACTLY which pocket to check. Cute handwriting, ${c.rivalName}.`,
          nextSceneImpactLabel: `${c.rivalName} snaps back hard next scene`,
          followUpReply: `Believe what you want—next time find out the hard way!`,
          friendshipDelta: -7, rivalryDelta: 11, cloutDelta: 9, dramaDelta: 10,
        },
      ],
    }),
  },
];

export const FEED_POST_SCENARIOS: FeedPostScenarioTemplate[] = [
  {
    id: 'fp_s1_table_shake',
    stage: 1,
    build: (c) => ({
      text: `Cameras barely warmed up in ${c.epTitle} and "${c.branchTitle}" already had half the room gripping their wine glasses 😭🍷`,
      firstComment: `Not the white-knuckle wine glasses!! Somebody check ${c.rivalName}’s pulse 💀`,
      replies: {
        supportive: {
          replyText: `Heavy is the head that runs the table, ${c.leadName}! Good energy only.`,
          reaction: `Always!! Real ones recognize real movement.`,
        },
        shady: {
          replyText: `Funny how you got all that commentary on Mansion Tea instead of at the table 💅`,
          reaction: `Oh trust me, I’m saving the encore for face-to-face!`,
        },
        stir: {
          replyText: `Wait till everybody finds out what ${c.thirdName} whispered right after that clip ☕👀`,
          reaction: `WAIT A MINUTE—drop the whisper right now, don’t leave us hanging!!`,
        },
      },
    }),
  },
  {
    id: 'fp_s1_side_eye_award',
    stage: 1,
    build: (c) => ({
      text: `Petition to hand out an Emmy for the side-eye that flew across the room during "${c.branchTitle}" 🏆👀`,
      firstComment: `The cameraman zoomed in so fast I got motion sickness 😂🔥`,
      replies: {
        supportive: {
          replyText: `Instant television classic—glad we’re giving the fans their money’s worth!`,
          reaction: `Number one show for a reason! 👑`,
        },
        shady: {
          replyText: `Easy to throw side-eyes from the cheap seats, sis.`,
          reaction: `Cheap seats?! Honey my chair costs more than your wardrobe!`,
        },
        stir: {
          replyText: `Crazy part is ${c.thirdName} was co-signing BOTH sides before the commercial break ☕`,
          reaction: `HOLD EVERYTHING—${c.thirdName} is playing double agent?! Calling a meeting!`,
        },
      },
    }),
  },
  {
    id: 'fp_s1_plot_twist_pulse',
    stage: 1,
    build: (c) => ({
      text: `Thought ${c.epTitle} was gonna be a chill brunch until "${c.branchTitle}" flipped the entire vibe in six seconds flat 🔥`,
      firstComment: `Nothing in this mansion stays chill past the appetizer course 😭`,
      replies: {
        supportive: {
          replyText: `If you can’t handle heat at brunch, stay out the boardroom!`,
          reaction: `SAY IT LOUDER FOR THE BACK TABLE!!`,
        },
        shady: {
          replyText: `You loved every second of that chaos—stop acting shocked on the timeline.`,
          reaction: `Oh I’m never shocked, just taking attendance!`,
        },
        stir: {
          replyText: `Ask ${c.thirdName} why she suddenly went quiet when the receipts came out 👀`,
          reaction: `OOOOH good question—speak up ${c.thirdName}, timeline’s waiting!`,
        },
      },
    }),
  },
  {
    id: 'fp_s2_hallway_rumor',
    stage: 2,
    build: (c) => ({
      text: `HALLWAY TEA: Word travels faster than Wi-Fi in here—"${c.memorySummary}" and somebody’s already pacing the foyer ☕🚨`,
      firstComment: `Say my government name next time instead of vague-posting from upstairs!`,
      replies: {
        supportive: {
          replyText: `Stay ten steps ahead—let the rumor mill spin while we collect checks.`,
          reaction: `Clocked in and unbothered! That’s the blueprint.`,
        },
        shady: {
          replyText: `Running a gossip blog from your bedroom won’t win you the boardroom, sweetheart.`,
          reaction: `Careful—some of us own the blog AND the boardroom!`,
        },
        stir: {
          replyText: `Wild how ${c.leadName} told a totally different version in the glam suite five minutes ago 👀`,
          reaction: `WAIT—${c.leadName} said WHAT?! Somebody bring her to the lounge RIGHT NOW!`,
        },
      },
    }),
  },
  {
    id: 'fp_s2_receipt_watch',
    stage: 2,
    build: (c) => ({
      text: `Friendly PSA for ${c.epTitle}: if you’re gonna scheme behind closed doors, check under the door crack first 💅📸 (${c.memorySummary})`,
      firstComment: `Not the door-crack patrol!! Who was eavesdropping in heels?! 😭`,
      replies: {
        supportive: {
          replyText: `Sharp eyes keep the crown safe—never let snakes move quiet.`,
          reaction: `1000%! Eyes in the back of my head all season.`,
        },
        shady: {
          replyText: `If you’re pressing your ear against doors, you’re already losing the game.`,
          reaction: `Better to listen early than cry at elimination!`,
        },
        stir: {
          replyText: `Funny—${c.leadName} swore YOU were the one whispering by the stairs ☕`,
          reaction: `OH SHE WANTS SMOKE?! Keep that same energy downstairs!`,
        },
      },
    }),
  },
  {
    id: 'fp_s3_finale_recap',
    stage: 3,
    build: (c) => ({
      text: `EPISODE RECAP (${c.epCode}): "${c.branchTitle}" just rewrote the entire power rankings. Some alliances got stronger, others just caught fire 👑🔥`,
      firstComment: `Already need the next episode—my jaw is STILL on the marble floor!!`,
      replies: {
        supportive: {
          replyText: `Every move leaves a mark. Onward to the next check!`,
          reaction: `Champagne on ice—we’re only getting warmed up! 🥂`,
        },
        shady: {
          replyText: `Enjoy your recap post while your spot on the scoreboard still exists 💅`,
          reaction: `Bold talk for somebody who barely survived that scene!`,
        },
        stir: {
          replyText: `Wait till the fans hear what ${c.thirdName} promised behind the scenes after wrap ☕`,
          reaction: `HOLD ON—${c.thirdName} made a side promise?! Spill it before next episode!!`,
        },
      },
    }),
  },
  {
    id: 'fp_s3_scoreboard_check',
    stage: 3,
    build: (c) => ({
      text: `WRAP CHECK (${c.epCode} · ${c.epTitle}): "${c.branchTitle}" proved who’s built for boardrooms and who’s just loud for clips 📈💅`,
      firstComment: `Shots FIRED before the credits even rolled!! 😭🔥`,
      replies: {
        supportive: {
          replyText: `Real strategy always ages better than loud noise. Respect!`,
          reaction: `Thank you!! Strategy pays the mortgage!`,
        },
        shady: {
          replyText: `Careful calling anybody "loud for clips" when you literally live on this feed 😂`,
          reaction: `Hey, my clips cash checks—worry about yours!`,
        },
        stir: {
          replyText: `Ask ${c.thirdName} why she liked three shady comments about you two minutes ago 👀`,
          reaction: `EXCUSE ME?! Pull up those likes right now!!`,
        },
      },
    }),
  },
];
