import {
  atom,
  read,
  set,
  plugin,
  shell,
  Stack,
  Row,
  Text,
  Heading,
  Button,
  Badge,
  Card,
  List,
  ListItem,
  Input,
  Separator,
  Callout,
  KeyValue,
  Spinner,
  type PanelContext,
} from 'orca'
import {
  DEFAULT_RELAYS,
  resolveActiveRelay,
  type RelayEntry,
  type RelayState,
} from './relays'

const relayState = atom<RelayState>('relayState', {
  relays: DEFAULT_RELAYS,
  activeRelayId: DEFAULT_RELAYS[0].id,
  health: {},
})
const loading = atom<boolean>('loading', true)
const busy = atom<boolean>('busy', false)
const errorMsg = atom<string | null>('errorMsg', null)
const draftName = atom<string>('draftName', '')
const draftUrl = atom<string>('draftUrl', '')
const draftConsole = atom<string>('draftConsole', '')

async function refreshState() {
  set(loading, true)
  set(errorMsg, null)
  try {
    const res = (await plugin.request('relays.getState', {})) as RelayState
    if (res && Array.isArray(res.relays)) {
      set(relayState, res)
    }
  } catch (err) {
    set(errorMsg, err instanceof Error ? err.message : String(err))
  } finally {
    set(loading, false)
  }
}

export function setup(ctx: PanelContext) {
  ctx.subscriptions.push(
    plugin.on('relays.changed', (next) => {
      if (next && typeof next === 'object' && Array.isArray((next as RelayState).relays)) {
        set(relayState, next as RelayState)
      }
    }),
  )
  void refreshState()
}

async function handleSelect(id: string) {
  set(busy, true)
  set(errorMsg, null)
  try {
    const next = (await plugin.request('relays.select', { id })) as RelayState
    set(relayState, next)
  } catch (err) {
    set(errorMsg, err instanceof Error ? err.message : String(err))
  } finally {
    set(busy, false)
  }
}

async function handleCheckHealth(id?: string) {
  set(busy, true)
  set(errorMsg, null)
  try {
    const next = (await plugin.request('relays.checkHealth', id ? { id } : {})) as RelayState
    set(relayState, next)
  } catch (err) {
    set(errorMsg, err instanceof Error ? err.message : String(err))
  } finally {
    set(busy, false)
  }
}

async function handleAddRelay() {
  const name = read(draftName).trim()
  const url = read(draftUrl).trim()
  const consoleUrl = read(draftConsole).trim()
  if (!name || !url) {
    set(errorMsg, 'Please enter both a relay name and an HTTPS MCP URL.')
    return
  }
  set(busy, true)
  set(errorMsg, null)
  try {
    const payload: Record<string, string> = { name, url }
    if (consoleUrl) payload.consoleUrl = consoleUrl
    const next = (await plugin.request('relays.add', payload)) as RelayState
    set(relayState, next)
    set(draftName, '')
    set(draftUrl, '')
    set(draftConsole, '')
  } catch (err) {
    set(errorMsg, err instanceof Error ? err.message : String(err))
  } finally {
    set(busy, false)
  }
}

async function handleRemove(id: string) {
  set(busy, true)
  set(errorMsg, null)
  try {
    const next = (await plugin.request('relays.remove', { id })) as RelayState
    set(relayState, next)
  } catch (err) {
    set(errorMsg, err instanceof Error ? err.message : String(err))
  } finally {
    set(busy, false)
  }
}

async function handleReset() {
  set(busy, true)
  set(errorMsg, null)
  try {
    const next = (await plugin.request('relays.resetDefaults', {})) as RelayState
    set(relayState, next)
  } catch (err) {
    set(errorMsg, err instanceof Error ? err.message : String(err))
  } finally {
    set(busy, false)
  }
}

function relayBadge(relay: RelayEntry, state: RelayState): { text: string; tone: 'success' | 'warning' | 'neutral' } {
  const h = state.health[relay.id]
  if (!h) return { text: relay.builtin ? 'Built-in' : 'Custom', tone: 'neutral' }
  if (h.ok) return { text: `${h.latencyMs}ms`, tone: 'success' }
  return { text: h.error ?? 'Error', tone: 'warning' }
}

export default function Panel() {
  const state = read(relayState)
  const isLoading = read(loading)
  const isBusy = read(busy)
  const err = read(errorMsg)
  const active = resolveActiveRelay(state.relays, state.activeRelayId)
  const activeHealth = state.health[active.id]

  return (
    <Stack gap="md">
      <Row justify="between" align="center" wrap>
        <Heading level={2}>SSMCP Relays</Heading>
        <Row gap="xs">
          <Button
            variant="outline"
            size="sm"
            icon="refresh"
            disabled={isBusy}
            onPress={() => void handleCheckHealth()}
          >
            Check All
          </Button>
        </Row>
      </Row>

      {isLoading ? (
        <Row gap="sm" align="center">
          <Spinner label="Loading relays" />
          <Text muted size="sm">
            Loading configured relays…
          </Text>
        </Row>
      ) : null}

      {err ? (
        <Callout tone="danger" title="Relay Action Failed" icon="warning">
          <Text size="sm">{err}</Text>
        </Callout>
      ) : null}

      <Card title={active.name} description="Currently selected SSMCP relay">
        <Stack gap="sm">
          <KeyValue
            label="Active relay details"
            items={[
              { label: 'MCP Endpoint', value: active.url, code: true },
              {
                label: 'Status',
                value: activeHealth
                  ? activeHealth.ok
                    ? `Reachable (${activeHealth.latencyMs} ms)`
                    : `Unreachable (${activeHealth.error ?? 'error'})`
                  : 'Not checked yet',
                tone: activeHealth ? (activeHealth.ok ? 'success' : 'warning') : 'neutral',
              },
              {
                label: 'Orca MCP Name',
                value: active.mcpServer ?? 'Custom (add URL in Settings → MCP servers)',
                code: Boolean(active.mcpServer),
              },
            ]}
          />
          <Row gap="xs" wrap>
            <Button
              variant="solid"
              tone="accent"
              size="sm"
              icon="activity"
              disabled={isBusy}
              onPress={() => void handleCheckHealth(active.id)}
            >
              Check Health
            </Button>
            {active.consoleUrl ? (
              <Button
                variant="outline"
                size="sm"
                icon="open-external"
                onPress={() => void shell.openExternal(active.consoleUrl!)}
              >
                Open Web Console
              </Button>
            ) : null}
          </Row>
        </Stack>
      </Card>

      <Stack gap="xs">
        <Row justify="between" align="center">
          <Text weight="semibold" size="sm">
            Relay List ({state.relays.length})
          </Text>
          <Text muted size="xs">
            Click a relay to switch
          </Text>
        </Row>
        <List label="Configured SSMCP relays">
          {state.relays.map((relay) => {
            const isActive = relay.id === active.id
            const badge = relayBadge(relay, state)
            return (
              <ListItem
                key={relay.id}
                title={relay.name}
                description={relay.url}
                icon={isActive ? 'check' : 'cloud'}
                current={isActive}
                disabled={isBusy}
                onPress={() => void handleSelect(relay.id)}
              >
                <Badge tone={badge.tone}>{badge.text}</Badge>
              </ListItem>
            )
          })}
        </List>
        {!active.builtin && state.relays.length > 1 ? (
          <Row justify="end">
            <Button
              variant="ghost"
              tone="danger"
              size="sm"
              icon="delete"
              disabled={isBusy}
              onPress={() => void handleRemove(active.id)}
            >
              Remove Selected Relay
            </Button>
          </Row>
        ) : null}
      </Stack>

      <Separator />

      <Card title="Add Custom Relay" description="Register a self-hosted ssmcpd or Cloudflare Worker relay">
        <Stack gap="sm">
          <Input
            label="Relay Name"
            placeholder="e.g. Homelab Relay"
            value={read(draftName)}
            onChange={(v) => set(draftName, v)}
          />
          <Input
            label="MCP Endpoint URL"
            placeholder="https://relay.example.com/mcp"
            value={read(draftUrl)}
            onChange={(v) => set(draftUrl, v)}
          />
          <Input
            label="Web Console URL (optional)"
            placeholder="https://relay.example.com/account/mounts"
            value={read(draftConsole)}
            onChange={(v) => set(draftConsole, v)}
          />
          <Row gap="xs" justify="between" wrap>
            <Button
              variant="solid"
              tone="accent"
              size="sm"
              icon="add"
              disabled={isBusy}
              onPress={() => void handleAddRelay()}
            >
              Add & Select Relay
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={isBusy}
              onPress={() => void handleReset()}
            >
              Reset Defaults
            </Button>
          </Row>
        </Stack>
      </Card>

      <Callout tone="neutral" title="Self-Hosted MCP Servers in Orca" icon="info">
        <Text size="sm">
          Built-in relays (ssmcp, ssmcp-api) are automatically registered under Settings → MCP
          servers → From plugins. For custom self-hosted relays, add the endpoint URL in Settings →
          MCP servers as well.
        </Text>
      </Callout>
    </Stack>
  )
}
