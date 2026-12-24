import https from 'node:https'
import tls from 'node:tls'
import { randomUUID } from 'node:crypto'

const OAUTH_URL = 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth'
// Токен выдаёт ngw…:9443, а чат живёт на другом хосте: ngw…/api/v2/chat/completions отвечает 400.
const CHAT_URL = 'https://gigachat.devices.sberbank.ru/api/v1/chat/completions'
const MODEL = 'GigaChat'

const MAX_MESSAGES = 40
const MAX_CONTENT = 20000

// Серверы Сбера подписаны Russian Trusted Root CA (Минцифры), которого нет в Node.js.
// Доверяем ему только в запросах этой функции, вместо NODE_TLS_REJECT_UNAUTHORIZED=0,
// который отключил бы проверку сертификатов целиком: через эти запросы идут ключ и личная переписка.
// Источник: https://gu-st.ru/content/lending/russian_trusted_root_ca_pem.crt
// SHA-256: D2:6D:2D:02:31:B7:C3:9F:92:CC:73:85:12:BA:54:10:35:19:E4:40:5D:68:B5:BD:70:3E:97:88:CA:8E:CF:31
// Действует до 27.02.2032.
const RUSSIAN_TRUSTED_ROOT_CA = `-----BEGIN CERTIFICATE-----
MIIFwjCCA6qgAwIBAgICEAAwDQYJKoZIhvcNAQELBQAwcDELMAkGA1UEBhMCUlUx
PzA9BgNVBAoMNlRoZSBNaW5pc3RyeSBvZiBEaWdpdGFsIERldmVsb3BtZW50IGFu
ZCBDb21tdW5pY2F0aW9uczEgMB4GA1UEAwwXUnVzc2lhbiBUcnVzdGVkIFJvb3Qg
Q0EwHhcNMjIwMzAxMjEwNDE1WhcNMzIwMjI3MjEwNDE1WjBwMQswCQYDVQQGEwJS
VTE/MD0GA1UECgw2VGhlIE1pbmlzdHJ5IG9mIERpZ2l0YWwgRGV2ZWxvcG1lbnQg
YW5kIENvbW11bmljYXRpb25zMSAwHgYDVQQDDBdSdXNzaWFuIFRydXN0ZWQgUm9v
dCBDQTCCAiIwDQYJKoZIhvcNAQEBBQADggIPADCCAgoCggIBAMfFOZ8pUAL3+r2n
qqE0Zp52selXsKGFYoG0GM5bwz1bSFtCt+AZQMhkWQheI3poZAToYJu69pHLKS6Q
XBiwBC1cvzYmUYKMYZC7jE5YhEU2bSL0mX7NaMxMDmH2/NwuOVRj8OImVa5s1F4U
zn4Kv3PFlDBjjSjXKVY9kmjUBsXQrIHeaqmUIsPIlNWUnimXS0I0abExqkbdrXbX
YwCOXhOO2pDUx3ckmJlCMUGacUTnylyQW2VsJIyIGA8V0xzdaeUXg0VZ6ZmNUr5Y
Ber/EAOLPb8NYpsAhJe2mXjMB/J9HNsoFMBFJ0lLOT/+dQvjbdRZoOT8eqJpWnVD
U+QL/qEZnz57N88OWM3rabJkRNdU/Z7x5SFIM9FrqtN8xewsiBWBI0K6XFuOBOTD
4V08o4TzJ8+Ccq5XlCUW2L48pZNCYuBDfBh7FxkB7qDgGDiaftEkZZfApRg2E+M9
G8wkNKTPLDc4wH0FDTijhgxR3Y4PiS1HL2Zhw7bD3CbslmEGgfnnZojNkJtcLeBH
BLa52/dSwNU4WWLubaYSiAmA9IUMX1/RpfpxOxd4Ykmhz97oFbUaDJFipIggx5sX
ePAlkTdWnv+RWBxlJwMQ25oEHmRguNYf4Zr/Rxr9cS93Y+mdXIZaBEE0KS2iLRqa
OiWBki9IMQU4phqPOBAaG7A+eP8PAgMBAAGjZjBkMB0GA1UdDgQWBBTh0YHlzlpf
BKrS6badZrHF+qwshzAfBgNVHSMEGDAWgBTh0YHlzlpfBKrS6badZrHF+qwshzAS
BgNVHRMBAf8ECDAGAQH/AgEEMA4GA1UdDwEB/wQEAwIBhjANBgkqhkiG9w0BAQsF
AAOCAgEAALIY1wkilt/urfEVM5vKzr6utOeDWCUczmWX/RX4ljpRdgF+5fAIS4vH
tmXkqpSCOVeWUrJV9QvZn6L227ZwuE15cWi8DCDal3Ue90WgAJJZMfTshN4OI8cq
W9E4EG9wglbEtMnObHlms8F3CHmrw3k6KmUkWGoa+/ENmcVl68u/cMRl1JbW2bM+
/3A+SAg2c6iPDlehczKx2oa95QW0SkPPWGuNA/CE8CpyANIhu9XFrj3RQ3EqeRcS
AQQod1RNuHpfETLU/A2gMmvn/w/sx7TB3W5BPs6rprOA37tutPq9u6FTZOcG1Oqj
C/B7yTqgI7rbyvox7DEXoX7rIiEqyNNUguTk/u3SZ4VXE2kmxdmSh3TQvybfbnXV
4JbCZVaqiZraqc7oZMnRoWrXRG3ztbnbes/9qhRGI7PqXqeKJBztxRTEVj8ONs1d
WN5szTwaPIvhkhO3CO5ErU2rVdUr89wKpNXbBODFKRtgxUT70YpmJ46VVaqdAhOZ
D9EUUn4YaeLaS8AjSF/h7UkjOibNc4qVDiPP+rkehFWM66PVnP1Msh93tc+taIfC
EYVMxjh8zNbFuoc7fzvvrFILLe7ifvEIUqSVIC/AzplM/Jxw7buXFeGP1qVCBEHq
391d/9RAfaZ12zkwFsl+IKwE/OZxW8AHa9i1p4GO0YSNuczzEm4=
-----END CERTIFICATE-----`

const CA = [...tls.rootCertificates, RUSSIAN_TRUSTED_ROOT_CA]

function post(url, headers, body, timeout) {
  return new Promise((resolve, reject) => {
    const req = https.request(
      url,
      {
        method: 'POST',
        ca: CA,
        headers: { Accept: 'application/json', ...headers, 'Content-Length': Buffer.byteLength(body) },
        signal: AbortSignal.timeout(timeout),
      },
      (res) => {
        const chunks = []
        res.on('data', (chunk) => chunks.push(chunk))
        res.on('error', reject)
        res.on('end', () => {
          let data = null
          try {
            data = JSON.parse(Buffer.concat(chunks).toString('utf8'))
          } catch {}
          resolve({ status: res.statusCode, data })
        })
      },
    )
    req.on('error', reject)
    req.end(body)
  })
}

class UpstreamError extends Error {
  constructor(stage, status) {
    super(`GigaChat ${stage}: HTTP ${status}`)
    this.stage = stage
    this.status = status
  }
}

// Токен живёт около 30 минут; храним его в памяти, пока жив экземпляр функции.
let cached = null
let pending = null

async function requestToken() {
  const { status, data } = await post(
    OAUTH_URL,
    {
      Authorization: `Basic ${process.env.GIGACHAT_KEY.trim()}`,
      RqUID: randomUUID(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    'scope=GIGACHAT_API_PERS',
    10_000,
  )
  if (status !== 200 || !data?.access_token) throw new UpstreamError('oauth', status)
  cached = { token: data.access_token, expiresAt: Number(data.expires_at) || 0 }
  return cached.token
}

function getToken() {
  if (cached && cached.expiresAt - Date.now() > 60_000) return cached.token
  pending ??= requestToken().finally(() => {
    pending = null
  })
  return pending
}

async function complete(messages) {
  const body = JSON.stringify({ model: MODEL, messages })
  const ask = async () =>
    post(CHAT_URL, { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' }, body, 35_000)

  let res = await ask()
  if (res.status === 401) {
    // Токен отозван раньше срока: получаем новый и пробуем ещё один раз.
    cached = null
    res = await ask()
  }
  const reply = res.data?.choices?.[0]?.message?.content?.trim()
  if (res.status !== 200 || !reply) throw new UpstreamError('chat', res.status)
  return reply
}

function parseMessages(input) {
  if (!Array.isArray(input) || !input.length || input.length > MAX_MESSAGES) return null
  const valid = input.every(
    (m) =>
      ['system', 'user', 'assistant'].includes(m?.role) &&
      typeof m.content === 'string' &&
      m.content.trim() &&
      m.content.length <= MAX_CONTENT,
  )
  return valid ? input.map(({ role, content }) => ({ role, content })) : null
}

const json = (reply, error, status = 200) =>
  Response.json({ reply, error }, { status, headers: { 'Cache-Control': 'no-store' } })

function describe(err) {
  if (err.name === 'AbortError' || err.name === 'TimeoutError') return ['GigaChat слишком долго не отвечает. Попробуй ещё раз.', 504]
  if (err.status === 429) return ['GigaChat сейчас перегружен. Подожди немного и попробуй ещё раз.', 429]
  if (err.status === 402) return ['На счёте GigaChat закончились токены.', 502]
  if (err.stage === 'oauth') return ['GigaChat не принял ключ доступа.', 502]
  return ['GigaChat сейчас недоступен. Попробуй чуть позже.', 502]
}

export default async (req) => {
  if (req.method !== 'POST') return json('', 'Нужен POST-запрос.', 405)
  if (!process.env.GIGACHAT_KEY) return json('', 'На сервере не настроен ключ GigaChat.', 500)

  const body = await req.json().catch(() => null)
  const messages = parseMessages(body?.messages)
  if (!messages) return json('', 'Неверный формат сообщений или слишком длинный текст.', 400)

  try {
    return json(await complete(messages), '')
  } catch (err) {
    // В лог только техническая причина, без ключа и текста переписки.
    console.error(err.message, err.code ?? '')
    return json('', ...describe(err))
  }
}
