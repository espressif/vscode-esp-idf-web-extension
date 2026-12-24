# ESP-IDF-WEB Extension for Visual Studio Code and Codespaces

Web extension of ESP-IDF for serial communication using [esptool-js](https://github.com/espressif/esptool-js) such as flash and monitor Espressif devices.

How to use
----------

1. Open a workspace folder with an ESP-IDF project in CodeSpaces or VSCode Web.
2. If you are using Codespaces, Install the [ESP-IDF extension](https://marketplace.visualstudio.com/items?itemName=espressif.esp-idf-extension) from the Visual Studio Code Marketplace.
3. Install the [ESP-IDF Web Extension](https://marketplace.visualstudio.com/items?itemName=espressif.esp-idf-web) from the Visual Studio Code Marketplace. Make sure that ESP-IDF Web Extension is installed in the Web section of vscode extension tab.
4. The ESP-IDF Web extension will show a status bar flash icon and a monitor icon.
5. (OPTIONAL) Press menu **View**, select **Command Palette...** and search for **ESP-IDF-Web Select serial port** command to select the serial port to use. An icon will appear in the status bar with the selected serial port PID and VID ![serialPort](./media/serialPort.png). The currently selected port can be reused for flash and monitor commands until it is disposed.
6. Run **ESP-IDF-Web Flash** ![flash](./media/flash.png), **ESP-IDF-Web Monitor** ![monitor](./media/monitor.png), **ESP-IDF-Web Flash and Monitor** or **ESP-IDF-Web Erase flash** commands. The browser will ask you for the serial port to use if not selected before (step 5).
7. Run **ESP-IDF-Web Disconnect serial port** or click at the serial port icon in the status bar ![serialPort](./media/serialPort.png) to dispose the current serial port.

You can also configure a github ESP-IDF project for Codespaces with the ESP-IDF Web extension and the ESP-IDF extension installed by adding a `.devcontainer/devcontainer.json` file with the following content:

```JSON
  {
    "name": "ESP-IDF Codespaces",
    "build": {
      "dockerfile": "Dockerfile",
      "args": {
        "DOCKER_TAG": "v5.3-rc1"
      }
    },
    "customizations": {
      "vscode": {
        "settings": {
          "terminal.integrated.defaultProfile.linux": "bash",
          "idf.espIdfPath": "/opt/esp/idf",
          "idf.customExtraPaths": "",
          "idf.toolsPath": "/opt/esp",
          "idf.gitPath": "/usr/bin/git",
          "idf.showOnboardingOnInit": false,
          "extensions.ignoreRecommendations": true
        },
        "extensions": [
          "espressif.esp-idf-extension",
          "espressif.esp-idf-web"
        ]
      }
    },
    "runArgs": ["--privileged"]
  }
```

and a `.devcontainer/Dockerfile` file with the following content:

```DOCKERFILE
  ARG DOCKER_TAG=latest
  FROM espressif/idf:${DOCKER_TAG}

  RUN echo "source /opt/esp/idf/export.sh > /dev/null 2>&1" >> ~/.bashrc

  ENTRYPOINT [ "/opt/esp/entrypoint.sh" ]

  CMD ["/bin/bash", "-c"]
```

After adding these files, just open the project in Codespaces ready to use. Make sure to build the project first using the ESP-IDF extension.

It might be necessary to manually install `ESP-IDF-Web extension` in Codespaces if it is not automatically installed.

## Commands

Press menu **View**, select **Command Palette...** and search for these commands:

`ESP-IDF-Web Flash` ![flash](./media/flash.png): Flash binaries from selected workspace to selected serial port. If no serial port was previously selected, it will ask the user for the serial port to use othewise use previously selected serial port.

`ESP-IDF-Web Monitor` ![monitor](./media/monitor.png): Start a serial monitor terminal connected to the selected serial port. This command can run without an opened workspace folder. If no serial port was previously selected, it will ask the user for the serial port to use othewise use previously selected serial port. The monitor uses `@espressif/esp-idf-monitor-js`. Press Ctrl+] to exit and Ctrl+R to reset. Other IDF monitor commands such as flash, bootloader reset, timestamps, and log capture also work with Ctrl and the command letter. When the build directory contains `project_description.json` and the application ELF, the monitor decodes addresses, panic backtraces, and core dumps.

`ESP-IDF-Web Flash and Monitor`: Flash binaries from selected workspace folder to selected serial port and start a serial monitor terminal to selected serial port. If no serial port was previously selected, it will ask the user for the serial port to use othewise use previously selected serial port.

`ESP-IDF-Web Erase flash`: Erase the entire flash of the device on the selected serial port. If no serial port was previously selected, it will ask the user for the serial port to use othewise use previously selected serial port.

`ESP-IDF-Web Select serial port`: Show the list of available serial ports for previous commands. The selected serial port will saved and shown in the status bar icon and re used by this extension commands.

`ESP-IDF-Web Disconnect serial port`: Dispose of currently selected serial port. This command is executed when you click the serial port shown in the status bar.

`ESP-IDF-Web Select monitor ROM ELF`: Open a file picker and store the selected ROM ELF path in `idfWeb.monitor.romElf`.

> **NOTE:** The `ESP-IDF-Web Flash` command depends on `flasher_args.json` from the ESP-IDF project build directory. The `ESP-IDF-Web Monitor` command uses `monitor_baud`, `target`, `app_elf`, and `bootloader_elf` from `project_description.json` when that file exists in the build directory. If no workspace folder is open or `project_description.json` is missing, monitor continues using `idfWeb.monitor.baudRate` and `idfWeb.monitor.target`. The build directory is `${workspaceFolder}/build` unless you set `idfWeb.buildPath`. Relative values are joined with the workspace folder. The resolved path is printed in the **ESP-IDF Web** output channel.

## Settings

`idfWeb.flashBaudRate`: Allow the user to set the flash baudrate being used to flash the current workspace folder ESP-IDF project application to your device.

`idfWeb.buildPath`: Build directory for flash and monitor artifacts (`flasher_args.json`, `project_description.json`, binary files). Empty (default) uses `${workspaceFolder}/build`. Relative values are joined with the workspace folder.

`idfWeb.enableStatusBarIcons`: Show or hide the ESP-IDF Web extension status bar icons: (Selected serial port, Flash and Monitor icons). This setting can only be modified in User Settings.

`idfWeb.useWebUsbCh340`: Select WCH CH340/CH341 adapters with WebUSB so flash can change baud rate in place. Enable this when native Web Serial keeps the adapter at 115200. Leave it off for CP2102, FTDI, ESP USB-JTAG, and CH343 (use Web Serial for those).

### ESP-IDF Web Monitor

These settings configure `@espressif/esp-idf-monitor-js`. They apply the next time the monitor starts.

`idfWeb.monitor.baudRate`: Baud rate for `ESP-IDF-Web Monitor` when no workspace folder is open or `project_description.json` is missing. Default is `115200` (`74880` or `115200`). The previous `idfWeb.monitorBaudRate` key is still read if the new key is unset.

`idfWeb.monitor.target`: Chip name used when `project_description.json` has no `target`. Default is `esp32`.

`idfWeb.monitor.printFilter`: ESP log filter, for example `wifi:I *:E`. Empty shows every line.

`idfWeb.monitor.eol`: Line ending written to the device. `CR`, `LF`, or `CRLF`. Default is `CR`.

`idfWeb.monitor.noReset`: Skip the hard reset that normally runs on the first open. Default is `false`.

`idfWeb.monitor.timestamps`: Prefix each chip line with a timestamp. Default is `false`.

`idfWeb.monitor.timestampFormat`: Timestamp format. Default is `%Y-%m-%d %H:%M:%S`.

`idfWeb.monitor.decodeAddresses`: Resolve `0x` addresses that fall in an executable ELF section. Default is `true`.

`idfWeb.monitor.decodePanic`: `backtrace` captures a panic register dump. `disable` leaves the dump undecoded. Default is `backtrace`.

`idfWeb.monitor.decodeCoredumps`: `info` captures a UART core dump. `disable` lets the bytes pass through. Default is `info`.

`idfWeb.monitor.autoColor`: Paint `I`, `W`, and `E` log lines. Default is `true`.

`idfWeb.monitor.reconnectDelay`: Seconds to wait before reopening a dropped port. Default is `0.5`.

`idfWeb.monitor.openPortAttempts`: Cold-start open attempts. `1` fails immediately, `0` retries forever. Default is `1`.

`idfWeb.monitor.encrypted`: Report flash requests as encrypted targets. Default is `false`.

`idfWeb.monitor.skipMenuKey`: When `true`, Ctrl monitor commands work without pressing the menu key first. Default is `true`.

`idfWeb.monitor.customResetSequence`: Custom bootloader sequence (`D0|R1|W0.1|U0,1`). Empty uses the default classic or USB-JTAG sequence.

`idfWeb.monitor.customHardResetSequence`: Custom hard-reset sequence. Empty uses the default hard reset.

`idfWeb.monitor.romElf`: Path to the ROM ELF used when an address is not in any application image. Empty skips ROM decode. Relative values are joined with the workspace folder. You can also run **ESP-IDF-Web Select monitor ROM ELF** to pick a file.

For `ESP-IDF-Web Monitor` command, the baud rate used is determined from build directory's `project_description.json` field called `monitor_baud` when that file exists. Otherwise the `idfWeb.monitor.baudRate` setting is used. Address decode, panic backtraces, and core dump reports use the ELF files named by `app_elf` and `bootloader_elf` when those files are present. If `idfWeb.monitor.romElf` is set, ROM addresses are decoded with that file.

## Test the extension

Run `yarn` to install dependencies

Run `yarn package` to generate the `esp-idf-web-extension.vsix` installer to install in Codespaces, Visual Studio Code or other compatibles IDEs.

Run `yarn run-in-browser <path-to-idf-project>` to start a Chromium browser with Visual Studio Code running the extension. (This environment does not provide a usable terminal).

You can also side load it into `vscode.dev` by following this [documentation](https://code.visualstudio.com/api/extension-guides/web-extensions#test-your-web-extension-in-vscode.dev).

## Known issues

WebSerial API doesn't identify currently selected serial port in the SerialPort information only USB ProductID and VendorID. More information in [here](https://github.com/WICG/serial/issues/128).
