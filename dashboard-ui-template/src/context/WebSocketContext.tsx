// Demo build: there is no server, so live updates are a no-op.
type Unsubscribe = () => void;
export interface DatabaseEvent {
  table: string;
  action: string;
}
const noop = (_table: string, _cb: (event: DatabaseEvent) => void): Unsubscribe => () => {};
export const useWebSocket = () => ({ subscribeToTable: noop });
