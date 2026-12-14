import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { createCourt, ROUND_SECONDS } from './court.js';
import {
  availableItems, equipItem, levelAt, loadProfile, openCapsule, settleRound, SLOTS, STORAGE_KEY, xpToNextLevel,
} from './progression.js';
import themeBanner from './assets/capsule-theme.jpg';
import playerBanner from './assets/capsule-player.jpg';
import mascotBanner from './assets/capsule-mascot.jpg';
import './style.css';

const LOBBY = '#/';
const PLAY = '#/play';
const SHOP = '#/shop';
const COLLECTION = '#/collection';
const PROFILE = '#/profile';
const pageTitles = {
  [LOBBY]: '철망 운동회',
  [PLAY]: '점수 도전',
  [SHOP]: '캡슐 상점',
  [COLLECTION]: '보관함',
  [PROFILE]: '마이페이지',
};

function currentPage() {
  const hash = window.location.hash;
  return Object.hasOwn(pageTitles, hash) ? hash : LOBBY;
}

function subscribeToPage(callback) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

function useCourt(equipped, report, finish) {
  const viewport = useRef(null);
  const court = useRef(null);
  const [error, setError] = useState(false);

  useLayoutEffect(() => {
    try {
      const game = createCourt(viewport.current, report, finish);
      court.current = game;
      return () => {
        game.dispose();
        court.current = null;
      };
    } catch (cause) {
      console.error(cause);
      setError(true);
    }
  }, [report, finish]);

  useLayoutEffect(() => {
    court.current?.setCosmetics(equipped);
  }, [equipped, report, finish]);

  return { viewport, court, error };
}

function CourtError() {
  return <p className="game-panel rounded-2xl p-4">이 브라우저에서 3D 코트를 열 수 없어요. WebGL 2를 지원하는 브라우저에서 다시 열어주세요.</p>;
}

function Progress({ profile }) {
  return (
    <p className="game-panel rounded-xl px-4 py-2 text-sm font-bold">
      레벨 {levelAt(profile.xp)} · 뽑기권 {profile.tickets}장 · 다음 레벨까지 {xpToNextLevel(profile.xp)} XP
    </p>
  );
}

const linkStyle = 'inline-block rounded-xl px-5 py-2 text-center font-bold';
const courtStyle = 'relative isolate overflow-hidden rounded-3xl bg-sky-200 shadow-xl';

const destinations = [
  [LOBBY, '로비'],
  [SHOP, '캡슐 상점'],
  [COLLECTION, '보관함'],
  [PROFILE, '마이페이지'],
];

function MainMenu({ page }) {
  return (
    <aside className="client-menu">
      <a className="client-brand" href={LOBBY}>철망 운동회</a>
      <nav aria-label="메인 메뉴" className="client-navigation">
        {destinations.map(([path, label]) => (
          <a key={path} className="lobby-menu-link" href={path}
            aria-current={page === path ? 'page' : undefined}>{label}</a>
        ))}
      </nav>
    </aside>
  );
}

function Home({ heading }) {
  return (
    <div className="client-home">
      <h1 ref={heading} tabIndex={-1} className="lobby-hero-title">철망 운동회</h1>
      <p className="lobby-hero-description">움직이는 동물 친구들을 맞혀 30초 동안 점수를 쌓아보세요.</p>
    </div>
  );
}

function LoadoutPreview({ equipped }) {
  const { viewport, error } = useCourt(equipped);
  return (
    <section className="loadout-preview" aria-labelledby="preview-title">
      <h2 id="preview-title" className="loadout-preview-title">장착 미리보기</h2>
      <div className="relative overflow-hidden bg-sky-200">
        <div ref={viewport} className="loadout-viewport" aria-label="장착한 선수와 마스코트가 있는 코트" />
        {error && <div className="absolute inset-0 grid place-items-center p-2"><CourtError /></div>}
      </div>
      <ul className="loadout-preview-caption">
        {Object.entries(SLOTS).map(([slot, { name, items }]) => (
          <li key={slot}>{name} · {items.find(({ id }) => id === equipped[slot])?.name}</li>
        ))}
      </ul>
    </section>
  );
}

function Profile({ profile }) {
  return (
    <>
      <section className="game-panel rounded-3xl p-5 sm:p-6" aria-labelledby="profile-progress">
        <h2 id="profile-progress" className="mb-2 text-xl font-black">내 진행 상황</h2>
        <Progress profile={profile} />
        <a className={`game-primary ${linkStyle} mt-4`} href={COLLECTION}>보관함 열기</a>
      </section>
    </>
  );
}

function SlotSelector({ current, onSelect }) {
  return (
    <div className="slot-selector" role="group" aria-label="아이템 종류">
      {Object.entries(SLOTS).map(([slot, { name }]) => (
        <button key={slot} type="button" aria-pressed={slot === current} onClick={() => onSelect(slot)}>
          {name}
        </button>
      ))}
    </div>
  );
}

function Collection({ profile, onEquip }) {
  const [slot, setSlot] = useState('theme');
  const { name, items } = SLOTS[slot];
  const owned = items.filter(({ id }) => profile.owned.includes(id));
  return (
    <div className="collection-screen">
      <SlotSelector current={slot} onSelect={setSlot} />
      <div className="collection-layout">
        <section className="collection-inventory" aria-labelledby="collection-title">
          <div className="collection-inventory-heading">
            <h2 id="collection-title">{name}</h2>
            <span>{owned.length}/{items.length} 보유</span>
          </div>
          <ul className="collection-items">
            {owned.map(({ id, name: itemName }) => (
              <li key={id}>
                <button type="button" aria-pressed={profile.equipped[slot] === id}
                  onClick={() => onEquip(slot, id)}>
                  <span>{itemName}</span>
                  <span>{profile.equipped[slot] === id ? '장착 중' : '장착'}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <LoadoutPreview equipped={profile.equipped} />
      </div>
    </div>
  );
}

function Game({ profile, onFinish, takeStartRequest }) {
  const [round, setRound] = useState({ phase: 'lobby', score: 0, seconds: ROUND_SECONDS, canHit: false });
  const [reward, setReward] = useState(null);
  const roundId = useRef(null);

  const finish = useCallback((score) => {
    if (currentPage() === PLAY) setReward(onFinish(roundId.current, score));
  }, [onFinish]);
  const { viewport, court, error } = useCourt(profile.equipped, setRound, finish);
  const startButton = useRef(null);
  const mascot = SLOTS.mascot.items.find(({ id }) => id === profile.equipped.mascot);
  const playing = round.phase === 'playing';
  const finished = round.phase === 'finished';

  useEffect(() => {
    if (finished) startButton.current?.focus();
  }, [finished]);

  const startRound = useCallback(() => {
    if (!court.current) return;
    roundId.current = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
    setReward(null);
    court.current.start();
    viewport.current?.focus();
  }, [court, viewport]);

  useLayoutEffect(() => {
    if (takeStartRequest()) startRound();
  }, [startRound, takeStartRequest]);

  return (
    <section className={`match-court ${courtStyle}`} aria-label="점수 도전 경기장">
      <div ref={viewport} className="h-full w-full" aria-label="3D 철망 테니스 코트" tabIndex={0} />
      {playing ? (
        <>
          <div className="match-hud" aria-label="경기 상황">
            <div className="match-score">
              <span>점수</span>
              <strong>{round.score}</strong>
            </div>
            <div className="match-clock" data-urgent={round.seconds <= 5}>
              <span>남은 시간</span>
              <strong>{round.seconds}<small> 초</small></strong>
              <progress aria-label="경기 남은 시간" max={ROUND_SECONDS} value={round.seconds} />
            </div>
          </div>
          <div className="match-footer">
            <p className="match-controls">A / D 이동 · 마우스 조준 · 클릭 또는 Space 타격</p>
            <p className="match-supply" data-ready={round.canHit}>
              {round.canHit ? '타격 준비' : `${mascot.name} 공 준비 중`}
            </p>
          </div>
        </>
      ) : (
        <div className="match-overlay">
          {error ? <CourtError /> : (
            <div className="match-summary">
              <div aria-live="polite">
                {finished ? (
                  <>
                    <p className="match-summary-label">최종 점수</p>
                    <strong className="match-final-score">{round.score}<small> 점</small></strong>
                    {reward && (
                      <dl className="match-rewards">
                        <div><dt>완주</dt><dd>+{reward.baseXp} XP</dd></div>
                        <div><dt>득점</dt><dd>+{reward.scoreXp} XP</dd></div>
                        {reward.tickets > 0 && <div><dt>뽑기권</dt><dd>+{reward.tickets}장</dd></div>}
                      </dl>
                    )}
                  </>
                ) : (
                  <>
                    <h2>점수 도전</h2>
                    <p className="match-summary-label">30초 동안 움직이는 동물 친구들을 맞혀보세요.</p>
                    <p className="match-controls">← / → 또는 A / D 이동 · 마우스 조준 · 클릭 또는 Space 타격</p>
                  </>
                )}
              </div>
              <div className="match-summary-actions">
                <button ref={startButton} type="button" className="game-primary" onClick={startRound}>
                  {finished ? '다시 하기' : '점수 도전 시작'}
                </button>
                {finished && <a className="game-secondary" href={LOBBY}>로비로</a>}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

const capsuleBanners = { theme: themeBanner, player: playerBanner, mascot: mascotBanner };

const capsuleDetails = {
  theme: '다음 경기를 꾸밀 새로운 코트 배경을 만나요.',
  player: '코트에서 함께 뛸 새 꼬마 선수를 만나요.',
  mascot: '공을 건네주는 새 친구를 만나요. 마스코트마다 공과 던지기 연출이 달라요.',
};

function Shop({ profile, onOpen }) {
  const [slot, setSlot] = useState('theme');
  const [reward, setReward] = useState(null);
  const { name, items } = SLOTS[slot];
  const remaining = availableItems(profile, slot).length;

  return (
    <div className="shop-screen">
      <div className="shop-toolbar">
        <SlotSelector current={slot} onSelect={setSlot} />
        <p className="shop-balance">뽑기권 <strong>{profile.tickets}장</strong></p>
      </div>
      <section className="capsule-showcase" aria-labelledby="capsules-title">
        <img className="capsule-artwork" src={capsuleBanners[slot]} alt="" />
        <div className="capsule-details">
          <h2 id="capsules-title">{name} 캡슐</h2>
          <p>{capsuleDetails[slot]}</p>
          <p className="capsule-count">수집 {items.length - remaining}/{items.length}</p>
          <button type="button" className="game-primary capsule-open"
            disabled={!profile.tickets || !remaining} onClick={() => {
              const item = onOpen(slot);
              if (item) setReward({ slot, name: item.name });
            }}>
            {remaining ? '캡슐 열기 · 1장' : '수집 완료'}
          </button>
          {remaining > 0 && !profile.tickets && <p className="capsule-hint">경기를 완료해 뽑기권을 모아보세요.</p>}
        </div>
      </section>
      <div className="capsule-reward" aria-live="polite">
        {reward?.slot === slot && (
          <>
            <p><strong>{reward.name}</strong> 획득</p>
            <a className="shop-collection-link" href={COLLECTION}>보관함에서 장착</a>
          </>
        )}
      </div>
    </div>
  );
}

function App() {
  const page = useSyncExternalStore(subscribeToPage, currentPage);
  const [profile, setProfile] = useState(() => loadProfile(() => window.localStorage));
  const profileRef = useRef(profile);
  const [storageError, setStorageError] = useState(false);
  const heading = useRef(null);
  const startRequested = useRef(false);
  const takeStartRequest = useCallback(() => {
    const requested = startRequested.current;
    startRequested.current = false;
    return requested;
  }, []);

  function playFromLobby() {
    startRequested.current = true;
    window.location.hash = PLAY;
  }
  const title = pageTitles[page];

  useEffect(() => {
    document.title = title;
    if (page !== PLAY) heading.current?.focus();
  }, [page, title]);

  const commit = useCallback((nextProfile) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProfile));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
    profileRef.current = nextProfile;
    setProfile(nextProfile);
  }, []);

  const finishRound = useCallback((id, score) => {
    const result = settleRound(profileRef.current, id, score);
    if (!result) return null;
    commit(result.profile);
    return result.reward;
  }, [commit]);

  function draw(slot) {
    const result = openCapsule(profileRef.current, slot);
    if (!result) return null;
    commit(result.profile);
    return result.item;
  }

  function equip(slot, id) {
    commit(equipItem(profileRef.current, slot, id));
  }

  return (
    <div className="game-theme min-h-screen">
      <main className="client-window">
        <section className="lobby-hero" aria-label="철망 운동회 게임 클라이언트">
          <MainMenu page={page} />
          {page === LOBBY ? <Home heading={heading} /> : (
            <div key={page} className={page === PLAY ? 'client-content client-match' : 'client-content'}>
              <h1 ref={heading} tabIndex={-1} className={page === PLAY ? 'sr-only' : 'client-page-title'}>{title}</h1>
              {page === PLAY && <Game profile={profile} onFinish={finishRound} takeStartRequest={takeStartRequest} />}
              {page === SHOP && <Shop profile={profile} onOpen={draw} />}
              {page === PROFILE && <Profile profile={profile} />}
              {page === COLLECTION && <Collection profile={profile} onEquip={equip} />}
            </div>
          )}
          {page !== PLAY && (
            <div className="client-actions">
              <button type="button" className="lobby-start" onClick={playFromLobby}>게임 시작</button>
            </div>
          )}
          {storageError && <p role="alert" className="client-alert">브라우저에 진행 상황을 저장할 수 없어요.</p>}
        </section>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
