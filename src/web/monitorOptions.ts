/*
 * Project: ESP-IDF Web Extension
 * File Created: Thursday, 24th December 2026 5:40:00 pm
 * Copyright 2026 Espressif Systems (Shanghai) CO LTD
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

import { IDFMonitorOptions } from "@espressif/esp-idf-monitor-js";
import {
  ConfigurationTarget,
  Uri,
  window,
  workspace,
} from "vscode";

const DEFAULT_MONITOR_BAUD_RATE = 115200;
const DEFAULT_MONITOR_TARGET = "esp32";

export type MonitorOptionSettings = Pick<
  IDFMonitorOptions,
  | "target"
  | "noReset"
  | "printFilter"
  | "eol"
  | "timestamps"
  | "timestampFormat"
  | "decodeAddresses"
  | "decodePanic"
  | "decodeCoredumps"
  | "autoColor"
  | "reconnectDelay"
  | "openPortAttempts"
  | "encrypted"
  | "customResetSequence"
  | "customHardResetSequence"
  | "keys"
>;

function splitPathSegments(value: string) {
  return value.split(/[/\\]+/).filter((segment) => segment.length > 0);
}

function isAbsolutePosixPath(value: string) {
  return value.startsWith("/");
}

function isUriString(value: string) {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(value);
}

function readMonitorConfig(workspaceFolder?: Uri) {
  return workspace.getConfiguration("", workspaceFolder);
}

function explicitConfigValue<T>(
  workspaceFolder: Uri | undefined,
  key: string,
): T | undefined {
  const inspected = readMonitorConfig(workspaceFolder).inspect<T>(key);
  return (
    inspected?.workspaceFolderValue ??
    inspected?.workspaceValue ??
    inspected?.globalValue
  );
}

export function getConfiguredMonitorBaudRate(workspaceFolder?: Uri) {
  const newBaud = explicitConfigValue<number>(
    workspaceFolder,
    "idfWeb.monitor.baudRate",
  );
  if (newBaud) {
    return newBaud;
  }
  const oldBaud = readMonitorConfig(workspaceFolder).get<number>(
    "idfWeb.monitorBaudRate",
  );
  if (oldBaud) {
    return oldBaud;
  }
  const defaultBaud = readMonitorConfig(workspaceFolder).get<number>(
    "idfWeb.monitor.baudRate",
  );
  return defaultBaud || DEFAULT_MONITOR_BAUD_RATE;
}

export function getConfiguredMonitorTarget(workspaceFolder?: Uri) {
  const target = readMonitorConfig(workspaceFolder).get<string>(
    "idfWeb.monitor.target",
  );
  return target || DEFAULT_MONITOR_TARGET;
}

export function readMonitorOptionSettings(
  workspaceFolder?: Uri,
): MonitorOptionSettings {
  const config = readMonitorConfig(workspaceFolder);
  const customReset = config.get<string>("idfWeb.monitor.customResetSequence");
  const customHardReset = config.get<string>(
    "idfWeb.monitor.customHardResetSequence",
  );
  return {
    target: getConfiguredMonitorTarget(workspaceFolder),
    noReset: config.get<boolean>("idfWeb.monitor.noReset") === true,
    printFilter: config.get<string>("idfWeb.monitor.printFilter") ?? "",
    eol: (config.get<string>("idfWeb.monitor.eol") ??
      "CR") as IDFMonitorOptions["eol"],
    timestamps: config.get<boolean>("idfWeb.monitor.timestamps") === true,
    timestampFormat:
      config.get<string>("idfWeb.monitor.timestampFormat") ||
      "%Y-%m-%d %H:%M:%S",
    decodeAddresses:
      config.get<boolean>("idfWeb.monitor.decodeAddresses") !== false,
    decodePanic: (config.get<string>("idfWeb.monitor.decodePanic") ??
      "backtrace") as IDFMonitorOptions["decodePanic"],
    decodeCoredumps: (config.get<string>("idfWeb.monitor.decodeCoredumps") ??
      "info") as IDFMonitorOptions["decodeCoredumps"],
    autoColor: config.get<boolean>("idfWeb.monitor.autoColor") !== false,
    reconnectDelay:
      config.get<number>("idfWeb.monitor.reconnectDelay") ?? 0.5,
    openPortAttempts:
      config.get<number>("idfWeb.monitor.openPortAttempts") ?? 1,
    encrypted: config.get<boolean>("idfWeb.monitor.encrypted") === true,
    customResetSequence: customReset?.trim() ? customReset.trim() : undefined,
    customHardResetSequence: customHardReset?.trim()
      ? customHardReset.trim()
      : undefined,
    keys: {
      skipMenuKey: config.get<boolean>("idfWeb.monitor.skipMenuKey") !== false,
    },
  };
}

export function resolveMonitorRomElfUri(
  configuredPath: string | undefined | null,
  workspaceFolder?: Uri,
): Uri | undefined {
  const trimmed = configuredPath?.trim() ?? "";
  if (!trimmed) {
    return undefined;
  }
  if (isUriString(trimmed)) {
    return Uri.parse(trimmed);
  }

  const hasWorkspaceFolderVar = /\$\{workspaceFolder\}/i.test(trimmed);
  let normalized = hasWorkspaceFolderVar
    ? trimmed.replace(/\$\{workspaceFolder\}/gi, "").replace(/^[/\\]+/, "")
    : trimmed;
  normalized = normalized.replace(/\\/g, "/").replace(/\/+$/, "");
  if (!normalized) {
    return workspaceFolder;
  }
  if (!hasWorkspaceFolderVar && isAbsolutePosixPath(normalized)) {
    if (workspaceFolder) {
      return workspaceFolder.with({ path: normalized });
    }
    return Uri.file(normalized);
  }
  if (!workspaceFolder) {
    return undefined;
  }
  const segments = splitPathSegments(normalized);
  if (segments.length === 0) {
    return undefined;
  }
  return Uri.joinPath(workspaceFolder, ...segments);
}

export async function loadMonitorRomElf(
  workspaceFolder?: Uri,
): Promise<Uint8Array | undefined> {
  const configuredPath = readMonitorConfig(workspaceFolder).get<string>(
    "idfWeb.monitor.romElf",
  );
  const trimmed = configuredPath?.trim() ?? "";
  if (!trimmed) {
    return undefined;
  }
  const romElfUri = resolveMonitorRomElfUri(trimmed, workspaceFolder);
  if (!romElfUri) {
    throw new Error(
      `Cannot resolve idfWeb.monitor.romElf path: ${trimmed}. Open a workspace folder or set an absolute path.`,
    );
  }
  try {
    return await workspace.fs.readFile(romElfUri);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `ROM ELF not found: ${romElfUri.toString()}. Set idfWeb.monitor.romElf to a readable ELF file. ${reason}`,
    );
  }
}

export async function selectMonitorRomElf() {
  const selected = await window.showOpenDialog({
    canSelectFiles: true,
    canSelectFolders: false,
    canSelectMany: false,
    filters: { elf: ["elf"] },
    openLabel: "Select ROM ELF",
    title: "Select monitor ROM ELF",
  });
  const romElfUri = selected?.[0];
  if (!romElfUri) {
    return;
  }
  const target = workspace.workspaceFolders?.length
    ? ConfigurationTarget.Workspace
    : ConfigurationTarget.Global;
  await workspace
    .getConfiguration("")
    .update("idfWeb.monitor.romElf", romElfUri.toString(), target);
  window.showInformationMessage(
    `Monitor ROM ELF set to ${romElfUri.toString()}`,
  );
}
