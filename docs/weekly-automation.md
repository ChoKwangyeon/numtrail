# 주간 스냅샷 자동 갱신 — 지금 상태와 실행 방법 (2027-01-02 v6 기준)

## 무엇이 준비되어 있나

`.github/workflows/weekly-snapshot.yml` 이 아래 순서를 그대로 수행합니다.

1. `node scripts/resolve_week.mjs` — GenRank.com API v2 `GET /runs?language=ko&scope=national&weeks=4` 로 **완료(completed)된 최신 측정 주** 판별 (입력 `week` 를 주면 그 주 사용)
2. `node scripts/fetch_snapshot.mjs --week <주> --slugs-file data/support-slugs.json` — `GET /questions/{slug}/results?language=ko&week=<주>` 를 질문 7개에 대해 호출 (429/Retry-After · 5xx 재시도 · 실패 시 커밋 금지)
3. `python3 contract/build_numtrail_v2_7.py` → `node scripts/update_weekly_tracking.mjs --week <주>` — 기준 주 색인 재빌드 + 관측 스냅샷 주 순서 재적용
4. `npm test` → `npm run check:privacy` → `node scripts/check_public_repo.mjs` → `npm run build` → `contract/verify_v2_7.py` (CI 순서: 테스트 → 빌드 → verify)
5. `git add data/snapshots public/t src/data` → 스테이징 blob 재점검 → 변경이 있을 때만 커밋(`chore(snapshot): weekly GenRank.com snapshot <주>`)·푸시 → GitHub Pages 배포

- 새 완료 주가 없으면 `resolve_week.mjs` 가 빈 주를 내고 이후 단계가 건너뛰어져 **아무것도 커밋하지 않습니다.**
- 이 파이프라인은 2주·3주 합성 E2E(`scripts/e2e_weekly.mjs` → `docs/e2e_weekly_output.txt`, `E2E WEEKLY: PASS`)로 검증되어 있습니다(실제 새 주 수집은 아직 0회 — 2026-12-27 주만 수집됨).

## 지금은 왜 자동(cron)이 꺼져 있나

- `weekly-snapshot.yml` 의 `schedule` 두 줄은 **주석 처리**되어 있습니다:
  ```yaml
  #   schedule:
  #     - cron: "0 18 * * 0"   # 월요일 03:00 KST (= 일요일 18:00 UTC)
  ```
- 2027-01-02 이 저장소에 연결된 GitHub App 토큰으로 이 파일의 주석을 해제해 푸시해 봤지만 거부되었습니다:
  `refusing to allow a GitHub App to create or update workflow .github/workflows/weekly-snapshot.yml without workflows permission`
  (저장소 소유자 계정 · `workflows` 권한이 있는 토큰이 아니면 워크플로 파일 자체를 pushed 할 수 없습니다.)

## 지금 바로 하는 방법 (수동 실행 · workflow_dispatch)

```bash
# 완료된 최신 주를 자동 판별해서 실행 (새 완료 주가 없으면 커밋 없음)
gh workflow run weekly-snapshot.yml -R chokwangyeon/numtrail

# 특정 주를 지정해서 실행
gh workflow run weekly-snapshot.yml -R chokwangyeon/numtrail -f week=2027-01-03

# 실행 결과 확인
gh run list -R chokwangyeon/numtrail --workflow weekly-snapshot.yml --limit 3
gh run watch -R chokwangyeon/numtrail <run-id>
```

필요한 Secret (이미 저장소에 설정되어 있어야 함): `GENRANK_KEY` · `PRIVATE_TOKENS` · `PRIVATE_ENV_REF_TOKENS` (없으면 개인정보 검사가 안전하게 실패해 커밋하지 않음).

## 자동(cron)으로 켜는 방법 — 저장소 소유자가 1분

1. GitHub 웹에서 `chokwangyeon/numtrail` → `.github/workflows/weekly-snapshot.yml` → 연필(Edit)
2. 아래 두 줄의 `#` 를 지웁니다.
   ```yaml
   on:
     schedule:
       - cron: "0 18 * * 0"
     workflow_dispatch:
   ```
3. Commit changes (소유자 계정으로 커밋해야 `workflows` 권한이 있습니다)
4. 다음 월요일 03:00 KST 또는 Actions 탭에서 수동 실행으로 확인

## 배포 후 확인 체크리스트

- `gh run list -R chokwangyeon/numtrail --limit 3` → `weekly-snapshot` success · 커밋 `chore(snapshot): weekly GenRank.com snapshot <주>`
- `https://chokwangyeon.github.io/numtrail/snapshot_status.json` → `week` 이 새 주인지
- 사이트 첫 화면 상태 배지 「스냅샷(새 주)」 · 견적 줄자·영수증·`/py`·`/scope` 표의 측정 주가 함께 바뀌는지
- `contract/verify_v2_7.py` 가 CI 에서 ALL PASS(=커밋·배포 전에 이미 검증됨)

## 실제로 API 를 부르는 곳 (참고)

| 경로 | 언제 | 키 |
|---|---|---|
| `GET /runs?language=ko&scope=national&weeks=2` | `next build` (배포 CI) · `resolve_week.mjs` | `GENRANK_KEY` (빌드 러너·Actions Secret) |
| `GET /questions/{slug}/results?language=ko&week={주}` | `next build` · `fetch_snapshot.mjs` · 브라우저 런타임 프로브(v6) | 빌드/Actions · **브라우저는 키 없음(no-cors)** |
| 같은 경로 (릴레이) | 브라우저 런타임 (`NEXT_PUBLIC_GENRANK_RELAY` 설정 시) | 릴레이 서버에만 (`server/genrank-relay.mjs`) |
