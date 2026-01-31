import * as signalR from '@microsoft/signalr';

const HUB_URL = 'https://localhost:53655';

export interface TagUpdate {
  tagId: number;
  tagName: string;
  value: any;
  quality: number;
  timestamp: string;
}

export interface AlarmUpdate {
  alarmId: number;
  message: string;
  priority: number;
  state: number;
  timestamp: string;
}

class SignalRService {
  private connection: signalR.HubConnection | null = null;
  private callbacks: Map<string, Set<Function>> = new Map();

  async connect(): Promise<void> {
    const token = localStorage.getItem('token');

    if (!token) {
      throw new Error('No authentication token found');
    }

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(`${HUB_URL}/hubs/scada`, {
        accessTokenFactory: () => token,
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: (retryContext) => {
          // Exponential backoff: 0, 2, 10, 30 seconds, then 30 seconds for all subsequent attempts
          if (retryContext.elapsedMilliseconds < 60000) {
            return Math.min(1000 * Math.pow(2, retryContext.previousRetryCount), 30000);
          }
          return 30000;
        },
      })
      .configureLogging(signalR.LogLevel.Information)
      .build();

    // Setup event handlers
    this.connection.onreconnecting((error) => {
      console.warn('SignalR reconnecting...', error);
      this.emit('reconnecting', error);
    });

    this.connection.onreconnected((connectionId) => {
      console.log('SignalR reconnected:', connectionId);
      this.emit('reconnected', connectionId);
    });

    this.connection.onclose((error) => {
      console.error('SignalR connection closed:', error);
      this.emit('closed', error);
    });

    // Setup server method handlers
    this.connection.on('TagUpdate', (update: TagUpdate) => {
      this.emit('tagUpdate', update);
    });

    this.connection.on('TagUpdates', (updates: TagUpdate[]) => {
      this.emit('tagUpdates', updates);
    });

    this.connection.on('AlarmTriggered', (alarm: AlarmUpdate) => {
      this.emit('alarmTriggered', alarm);
    });

    this.connection.on('AlarmAcknowledged', (data: any) => {
      this.emit('alarmAcknowledged', data);
    });

    this.connection.on('WriteTagResult', (result: any) => {
      this.emit('writeTagResult', result);
    });

    try {
      await this.connection.start();
      console.log('SignalR connected successfully');
      this.emit('connected');
    } catch (error) {
      console.error('SignalR connection failed:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.connection) {
      await this.connection.stop();
      this.connection = null;
      console.log('SignalR disconnected');
    }
  }

  isConnected(): boolean {
    return this.connection?.state === signalR.HubConnectionState.Connected;
  }

  async subscribeToProject(projectId: number): Promise<void> {
    if (!this.connection) throw new Error('Not connected');
    await this.connection.invoke('SubscribeToProject', projectId);
  }

  async unsubscribeFromProject(projectId: number): Promise<void> {
    if (!this.connection) throw new Error('Not connected');
    await this.connection.invoke('UnsubscribeFromProject', projectId);
  }

  async subscribeToScreen(screenId: number): Promise<void> {
    if (!this.connection) throw new Error('Not connected');
    await this.connection.invoke('SubscribeToScreen', screenId);
  }

  async unsubscribeFromScreen(screenId: number): Promise<void> {
    if (!this.connection) throw new Error('Not connected');
    await this.connection.invoke('UnsubscribeFromScreen', screenId);
  }

  async writeTagValue(tagId: number, value: any): Promise<void> {
    if (!this.connection) throw new Error('Not connected');
    await this.connection.invoke('WriteTagValue', tagId, value);
  }

  async acknowledgeAlarm(alarmHistoryId: number): Promise<void> {
    if (!this.connection) throw new Error('Not connected');
    await this.connection.invoke('AcknowledgeAlarm', alarmHistoryId);
  }

  // Event emitter methods
  on(event: string, callback: Function): void {
    if (!this.callbacks.has(event)) {
      this.callbacks.set(event, new Set());
    }
    this.callbacks.get(event)!.add(callback);
  }

  off(event: string, callback: Function): void {
    const callbacks = this.callbacks.get(event);
    if (callbacks) {
      callbacks.delete(callback);
    }
  }

  private emit(event: string, ...args: any[]): void {
    const callbacks = this.callbacks.get(event);
    if (callbacks) {
      callbacks.forEach((callback) => callback(...args));
    }
  }
}

export const signalRService = new SignalRService();
