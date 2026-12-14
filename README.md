# CCL Game

CCL 동아리의 브라우저용 3D 철망 테니스 게임입니다.

## 실행

Node.js 24에서 프로젝트 루트에서 실행합니다.

```sh
npm install
npm run dev
```

Vite가 터미널에 표시하는 주소를 WebGL 2를 지원하는 브라우저에서 엽니다. **점수 도전 시작**을 누른 뒤 A/D 또는 방향키로 움직이고, 마우스로 조준해 클릭 또는 Space로 공을 칩니다. 아기 수달이 던진 공이 도착하면 원하는 때 칠 수 있습니다. 이전 공이 날아가는 동안에도 다음 공이 준비되면 타격할 수 있습니다. 제한 시간은 30초이며 명중 한 번에 1점을 얻습니다.

배포용 정적 파일은 `npm run build`로 `dist/`에 생성합니다.

## OpenSpec 사용법

### 처음 한 번 · 터미널

이 저장소의 `openspec/`에는 첫 변경 초안이 들어 있습니다. CLI와 Codex 연동을 설치하려면 저장소 루트에서 실행합니다.

```sh
brew install openspec
openspec init --tools codex
openspec status --change first-playable
openspec validate first-playable --strict
```

npm으로 설치하는 경우 Node.js 22.20.0 이상에서 `npm install -g @fission-ai/openspec`을 실행한 뒤 같은 초기화 명령을 사용합니다.

### 변경 작업 · Codex 채팅

1. 아이디어가 흐릿하면 `$openspec-explore first-playable`로 플레이 목표와 핵심 행동을 논의합니다.
2. 첫 변경은 이미 초안이 있으므로 Codex에 “`first-playable`의 명세, 설계와 작업 목록에 우리가 정한 핵심 행동과 종료 조건을 반영해줘”라고 요청합니다. 새 변경을 만들 때는 `$openspec-propose` 뒤에 만들 기능과 범위를 적습니다.
3. 변경의 명세와 시나리오를 팀이 확인한 뒤 `$openspec-apply first-playable`로 구현합니다.
4. 직접 플레이해 시나리오를 확인하고 `$openspec-archive first-playable`로 마무리합니다. 확정된 동작은 `openspec/specs/`에 반영되고 변경 폴더는 `openspec/changes/archive/`로 이동합니다.

## 첫 플레이 버전

[변경 제안](openspec/changes/first-playable/proposal.md) · [플레이 명세](openspec/changes/first-playable/specs/play-session/spec.md) · [설계](openspec/changes/first-playable/design.md) · [작업 목록](openspec/changes/first-playable/tasks.md)
