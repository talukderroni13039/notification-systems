import { Injectable, signal } from '@angular/core';
import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr';
import { environment } from '../../environments/environment';
import { ConnectionState, NotificationDto, UnreadCountResponse } from './models';

export interface RealtimeHandlers {
  onNotification: (notification: NotificationDto) => void;
  onUnreadCountChanged: (unreadCount: number) => void;
}

@Injectable({ providedIn: 'root' })
export class SignalRService {
  private hub: HubConnection | null = null;

  private readonly stateSignal = signal<ConnectionState>('disconnected');
  readonly state = this.stateSignal.asReadonly();

  /**
   * Connects (or reconnects) the hub for the given user. Any previous
   * connection is torn down first, so switching users rejoins the right group.
   */
  async connect(userId: string, handlers: RealtimeHandlers): Promise<void> {
    await this.disconnect();

    const hub = new HubConnectionBuilder()
      .withUrl(`${environment.apiBaseUrl}/hubs/notifications?userId=${userId}`)
      .withAutomaticReconnect([0, 1000, 3000, 5000, 10000])
      .configureLogging(LogLevel.Warning)
      .build();

    hub.on('ReceiveNotification', (notification: NotificationDto) =>
      handlers.onNotification(notification),
    );
    hub.on('UnreadCountChanged', (payload: UnreadCountResponse) =>
      handlers.onUnreadCountChanged(payload.unreadCount),
    );

    hub.onreconnecting(() => this.stateSignal.set('connecting'));
    hub.onreconnected(() => this.stateSignal.set('connected'));
    hub.onclose(() => {
      if (this.hub === hub) {
        this.stateSignal.set('disconnected');
      }
    });

    this.hub = hub;
    await this.start(hub);
  }

  async disconnect(): Promise<void> {
    const hub = this.hub;
    this.hub = null;
    if (hub) {
      await hub.stop().catch(() => undefined);
    }
    this.stateSignal.set('disconnected');
  }

  private async start(hub: HubConnection): Promise<void> {
    if (this.hub !== hub) {
      return; // a user switch happened while we were waiting
    }
    this.stateSignal.set('connecting');
    try {
      await hub.start();
      if (this.hub === hub) {
        this.stateSignal.set('connected');
      }
    } catch {
      if (this.hub === hub) {
        this.stateSignal.set('disconnected');
        // Initial connect failed (automatic reconnect only covers drops):
        // retry every 5s until it succeeds or the user switches.
        setTimeout(() => {
          if (this.hub === hub && hub.state === HubConnectionState.Disconnected) {
            void this.start(hub);
          }
        }, 5000);
      }
    }
  }
}
