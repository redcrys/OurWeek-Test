# Our Week 4.0.0 Beta 1 설치 설명서

## 1. 테스트 페이지 만들기

기존 계정을 그대로 쓰되 기존 저장소와 Supabase 프로젝트는 그대로 두세요. 테스트용 이름으로 두 곳 모두 OurWeek-Test를 권장합니다.

1. PC에서 ZIP을 풀고 [GitHub 저장소 만들기](https://github.com/new)로 이동합니다. 개인 계정 아래 OurWeek-Test를 만들고 무료 Pages 사용 시 Public을 선택합니다. README 자동 생성은 끕니다.
2. 새 저장소 화면의 uploading an existing file 또는 Add file → Upload files에서 압축을 푼 **파일 전체**를 올리고 Commit changes를 누릅니다. 저장소를 열자마자 index.html이 보여야 합니다. config.js는 다음 단계에서 만들어요.
3. Settings → Pages → Build and deployment에서 Deploy from a branch를 선택합니다. main(또는 기본 브랜치), / (root)를 선택하고 Save를 누릅니다.
4. 배포가 끝나면 Visit site를 누릅니다. 주소는 보통 https://아이디.github.io/OurWeek-Test/ 입니다. 설치 도우미 02부터 진행하세요. 체험 모드의 변경은 실제 DB로 옮겨지지 않습니다.

## 2. 새 DB 준비

1. [Supabase](https://supabase.com/dashboard)에서 New project를 선택하세요. 기존 프로젝트는 건드리지 않습니다. DB 암호는 따로 보관하세요. 무료 프로젝트 한도에 걸리더라도 운영 프로젝트는 삭제하거나 중지하지 마세요.
2. 프로젝트 준비 후 새 프로젝트 이름을 다시 확인합니다. 설치 도우미의 설치 SQL 복사 → Supabase SQL Editor → New query → 붙여넣기 → Run 순서로 진행합니다. 복사가 안 되면 install.sql을 텍스트로 열어 전체를 복사하세요.
3. 결과 한 줄에 표시된 최초 설정키를 잠시 안전하게 보관합니다. 다시 실행해도 기존 데이터는 유지됩니다. 기존 v3 테이블이 감지되면 중단됩니다.

## 3. 테스트 홈페이지와 연결

1. 새 프로젝트의 Connect에서 Project URL, Settings → API Keys에서 sb_publishable_ 로 시작하는 공개 키를 찾습니다. Data API가 활성화되어 있어야 합니다.
2. 본인 Pages의 setup.html에서 두 값을 입력하고 연결 테스트를 누릅니다. 표시된 프로젝트 주소가 맞으면 config.js를 다운로드하세요. GitHub에는 이 공개용 파일만 추가합니다. 비밀번호나 설정키, 개인 백업 파일은 올리지 마세요.
3. 테스트 저장소 최상위에 config.js를 올리고 Commit changes를 누릅니다. 배포 완료 후 Visit site를 다시 엽니다. 계속 도우미가 보이면 파일명(config.js.txt, config (1).js 주의), 파일 위치, Pages 배포 완료 여부를 확인하고 강력 새로고침하세요.
4. 가상 구성원 한 명 이상을 입력하고 최초 설정키와 새 관리자 암호로 저장합니다. DB 암호와 관리자 암호는 별개입니다. 일정은 누구나 볼 수 있으니 처음에는 가상 데이터로 시험하세요.

## 4. 기존 시간표 이전 시험

기존 관리자 모드에서 JSON을 저장한 후 **테스트 페이지**에서 관리자 → 설정 → 일정 백업 및 복원 → 파일 선택으로 가져옵니다. 다른 사용자가 볼 수 있는 데이터만 사용하세요. 기존 DB를 연결할 필요가 없습니다.

- 기존 페이지는 유지됩니다. 가져올 때마다 구성원과 사본 페이지가 추가됩니다. 동명이인도 자동 통합하지 않습니다.
- v3.1에서는 일정에 등장하는 이름을 등록합니다. &로 연결된 이름은 복수 선택, 가족공통은 새 구성원까지 포함하는 전체 일정으로 변환합니다.
- 가족 기본 디자인, 개인 화면 설정, 관리자 비밀번호는 그대로 유지됩니다. 페이지별 일정 수, 구성원 조합, 장소와 메모를 대조하고 원본은 보관하세요.
- 문제가 있으면 기존 홈페이지로 돌아가면 됩니다. setup.html의 연결 확인은 DB 조회만 검사하므로 편집과 실시간 반영은 CHECKLIST.md로 확인하세요.
