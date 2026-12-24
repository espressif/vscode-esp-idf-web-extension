/*
 * Project: ESP-IDF Web Extension
 * File Created: Wednesday, 19th June 2024 9:29:17 am
 * Copyright 2024 Espressif Systems (Shanghai) CO LTD
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *    http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { MonitorTerminal } from "@espressif/esp-idf-monitor-js";
import {
  Event,
  EventEmitter,
  Pseudoterminal,
  TerminalDimensions,
} from "vscode";

export class MonitorPseudoterminal implements Pseudoterminal, MonitorTerminal {
  private writeEmitter = new EventEmitter<string>();
  public onDidWrite: Event<string> = this.writeEmitter.event;
  private closeEmitter = new EventEmitter<number>();
  public onDidClose: Event<number> = this.closeEmitter.event;
  private dataListeners: Array<(data: string) => void> = [];
  private closed = false;

  public constructor(
    private readonly onOpenTerminal: () => Promise<void>,
    private readonly onCloseTerminal: () => Promise<void>,
  ) {}

  public write(data: string): void {
    const output = data.replace(/\r/g, "").replace(/\n/g, "\r\n");
    this.writeEmitter.fire(output);
  }

  public onData(callback: (data: string) => void): { dispose(): void } {
    this.dataListeners.push(callback);
    return {
      dispose: () => {
        this.dataListeners = this.dataListeners.filter(
          (listener) => listener !== callback,
        );
      },
    };
  }

  public async open(
    _initialDimensions: TerminalDimensions | undefined,
  ): Promise<void> {
    await this.onOpenTerminal();
  }

  public async close(): Promise<void> {
    if (this.closed) {
      return;
    }
    this.closed = true;
    await this.onCloseTerminal();
    this.closeEmitter.fire(0);
  }

  public handleInput(data: string): void {
    for (const listener of this.dataListeners) {
      listener(data);
    }
  }
}
