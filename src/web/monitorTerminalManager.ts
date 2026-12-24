/*
 * Project: ESP-IDF Web Extension
 * File Created: Thursday, 14th November 2024 12:28:12 pm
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

import {
  IDFMonitor,
  MonitorPort,
} from "@espressif/esp-idf-monitor-js";
import { Terminal, Uri, window } from "vscode";
import {
  getMonitorSessionInfo,
  handleMonitorError,
  MonitorSessionInfo,
} from "./utils";
import {
  loadMonitorRomElf,
  readMonitorOptionSettings,
} from "./monitorOptions";
import { MonitorPseudoterminal } from "./serialPseudoTerminal";

export const TERMINAL_NAME = "ESP-IDF Web Monitor";

export class IDFWebMonitorTerminal {
  private static instance: Terminal | undefined = undefined;
  private static pty: MonitorPseudoterminal | undefined = undefined;
  private static monitor: IDFMonitor | undefined = undefined;
  private static workspaceFolder: Uri | undefined = undefined;
  private static port: SerialPort | undefined = undefined;
  private static disposing = false;

  static async init(workspaceFolder: Uri | undefined, port: SerialPort) {
    if (!this.instance) {
      this.instance = await this.createMonitorTerminal(
        workspaceFolder,
        port,
      );
    }
    return this.instance;
  }

  static exists() {
    return this.instance !== undefined;
  }

  static async dispose() {
    if (this.disposing) {
      return;
    }
    this.disposing = true;
    try {
      const monitor = this.monitor;
      const terminal = this.instance;
      this.monitor = undefined;
      this.pty = undefined;
      this.instance = undefined;
      this.workspaceFolder = undefined;
      this.port = undefined;
      await monitor?.stop();
      terminal?.dispose();
    } finally {
      this.disposing = false;
    }
  }

  static async createMonitorTerminal(
    workspaceFolder: Uri | undefined,
    port: SerialPort,
  ) {
    let session: MonitorSessionInfo;
    try {
      session = await getMonitorSessionInfo(workspaceFolder);
    } catch (error) {
      handleMonitorError(error);
      return;
    }
    if (!session.baudRate) {
      return;
    }

    this.workspaceFolder = workspaceFolder;
    this.port = port;
    this.pty = new MonitorPseudoterminal(
      () => this.startMonitor(session, port),
      async () => {
        if (!this.disposing) {
          await this.dispose();
        }
      },
    );
    const idfTerminal = window.createTerminal({
      name: TERMINAL_NAME,
      pty: this.pty,
    });
    idfTerminal.show();
    return idfTerminal;
  }

  private static async startMonitor(
    session: MonitorSessionInfo,
    port: SerialPort,
  ) {
    const pty = this.pty;
    if (!pty) {
      return;
    }
    const workspaceFolder = this.workspaceFolder;
    try {
      const options = readMonitorOptionSettings(workspaceFolder);
      const romElf = await loadMonitorRomElf(workspaceFolder);
      const monitor = new IDFMonitor({
        port: port as unknown as MonitorPort,
        terminal: pty,
        baudRate: session.baudRate,
        elfFiles: session.elfFiles,
        romElf,
        ...options,
        target: session.target ?? options.target,
      });
      this.monitor = monitor;
      this.wireEvents(monitor);
      await monitor.start();
    } catch (error) {
      handleMonitorError(error);
      await this.dispose();
    }
  }

  private static wireEvents(monitor: IDFMonitor) {
    monitor.on("exit", () => {
      void this.dispose();
    });
    monitor.on("gdb_stub", () => {
      window.showInformationMessage(
        "GDB stub detected. This web extension cannot attach a debugger; continuing the monitor.",
      );
      void monitor.continueStub();
    });
    monitor.on("flash", () => {
      void this.handleFlashRequest();
    });
  }

  private static async handleFlashRequest() {
    const workspaceFolder = this.workspaceFolder;
    const port = this.port;
    await this.dispose();
    if (!workspaceFolder || !port) {
      window.showErrorMessage(
        "Open a workspace folder to flash from the monitor.",
      );
      return;
    }
    const { flashAndMonitor } = await import("./webserial");
    await flashAndMonitor(workspaceFolder, port);
  }
}
