# honeytoon-book-search

약도에 책장번호 표시
![image](https://github.com/raculus/honeytoon-book-search/assets/55644933/fc3470a8-c88a-4256-b0fb-2f915f0ae728)

도서명 검색 / 카테고리 필터링
![image](https://github.com/raculus/honeytoon-book-search/assets/55644933/c0a1c9cc-94f7-48a1-b1db-23b14407af72)

## Docker 배포

### 1. 이미지 빌드 및 Docker Hub 푸시 (로컬)

```bash
docker build -t raculus/tooncafe:jeju .
docker push raculus/tooncafe:jeju
```

### 2. 서버용 `compose.yml`

NPM(Nginx Proxy Manager)과 같은 Docker 네트워크를 사용하도록 구성한 서버용 예시입니다. `<npm-network-name>` 부분을 실제 NPM 컨테이너가 속한 네트워크 이름으로 바꿔 사용하세요. (로컬 저장소의 `compose.yml`은 빌드용)

```yaml
services:
  honeytoon-book-search:
    image: raculus/tooncafe:jeju
    container_name: honeytoon-book-search
    restart: unless-stopped
    ports:
      - "3002:3001"
    environment:
      NODE_ENV: production
      TZ: Asia/Seoul
    volumes:
      - ./logs:/app/logs
    networks:
      - npm_network
    healthcheck:
      test: ["CMD-SHELL", "bun -e \"fetch('http://127.0.0.1:3001/').then(r => process.exit(r.ok || r.status < 500 ? 0 : 1)).catch(() => process.exit(1))\""]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 10s

networks:
  npm_network:
    external: true
    name: <npm-network-name>
```

### 3. 서버 업데이트

```bash
# 최신 이미지 풀 및 컨테이너 재시작
docker compose pull && docker compose up -d

# 상태 및 로그 확인
docker compose ps
docker compose logs -f --tail=50

# 이전 미사용 이미지 정리 (선택)
docker image prune -f
```

### 4. `docker run` 단독 실행 시

NPM에서 컨테이너 이름으로 프록시하는 경우(`http://honeytoon-book-search:3001`) `--network` 옵션이 필요합니다.

```bash
docker pull raculus/tooncafe:jeju && docker stop honeytoon-book-search && docker rm honeytoon-book-search
docker run -d --name honeytoon-book-search --restart unless-stopped --network <npm-network-name> -p 3002:3001 -e NODE_ENV=production -e TZ=Asia/Seoul -v "$(pwd)/logs:/app/logs" raculus/tooncafe:jeju
```

NPM 컨테이너가 속한 네트워크 이름 확인:

```bash
docker inspect -f '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}' <npm-container-name>
```

## Nginx Proxy Manager + Cloudflare SSL 연동

### 1. Cloudflare 설정

1. **DNS**: 도메인 레코드(`A` 또는 `CNAME`)를 서버 IP로 등록하고 **Proxy status: Proxied(주황 구름)** 활성화
2. **SSL/TLS → Origin Server**: Origin Certificate 발급 후 Certificate(`.pem`)와 Private Key(`.key`) 저장
3. **SSL/TLS → Overview**: 암호화 모드를 **Full (strict)**로 설정

### 2. Nginx Proxy Manager 설정

1. **SSL Certificates → Add SSL Certificate → Custom**
   - Cloudflare에서 발급한 Origin Certificate와 Private Key 업로드
2. **Hosts → Proxy Hosts → Add Proxy Host**
   - **Details**
     - Domain Names: 연결할 도메인 입력
     - Scheme: `http`
     - Forward Hostname / IP:
       - 같은 Docker 네트워크 사용 시: `honeytoon-book-search` / Port `3001`
       - 호스트 IP 경유 시: `<호스트IP>` / Port `3002`
     - Block Common Exploits 활성화 (권장)
   - **SSL**
     - SSL Certificate: 위에서 등록한 Cloudflare Origin 인증서 선택
     - Force SSL, HTTP/2 Support 활성화

> **참고**: 컨테이너 이름으로 연결하려면 `honeytoon-book-search` 컨테이너와 NPM 컨테이너가 동일한 Docker 네트워크에 연결되어 있어야 합니다. Cloudflare **Flexible** 모드는 리다이렉트 루프나 구간 미암호화 문제가 생길 수 있으므로 **Full (strict)** + Origin Certificate 구성을 권장합니다.
