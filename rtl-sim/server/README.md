# Run code on a server

With this, people paste code into the guide and see the chart with nothing to install. The simulators and scripts live on one small server. Only people with an access key can use it.

**Status:** the server, the sandbox, the page and Caddy run on a rented machine with 2 CPU cores and 4 GB (Hetzner CX23, Ubuntu 24.04), set up with the steps below on 26 December 2026.

## What you need

- A server with Ubuntu 24.04, an **Intel or AMD** processor (not ARM), 2 CPU cores and 4 GB of memory. One run uses one core and about 200 MB.
- An address for it, such as `sim.example.com`: a domain or subdomain whose A record points to the server. HTTPS needs a name; the certificate is free and Caddy gets it by itself.
- Ports 80 and 443 open. The `emu` files for V2, V3 or both, packed (`.xz`) or not.

Do not offer the `emu` files for download: they contain OpenNCB, which has no licence. On the server they are never sent to anyone. Ask the OpenNCB authors before you open the server to the public.

## Set up

On the server:

```
sudo git clone https://github.com/NenadLukic1/kmh_core_cpu_guide /opt/kmh_core_cpu_guide
```

From your computer, copy the simulators to it. Any name that starts with `emu` works:

```
scp emu*.xz root@sim.example.com:/opt/kmh_core_cpu_guide/rtl-sim/
```

On the server again:

```
sudo bash /opt/kmh_core_cpu_guide/rtl-sim/server/setup.sh sim.example.com
sudo python3 /opt/kmh_core_cpu_guide/rtl-sim/server/server.py add ana
```

`setup.sh` installs the packages, unpacks the simulators, tries every simulator in the sandbox, and starts the service. It replaces `/etc/caddy/Caddyfile` (an existing one is kept next to it), so use a machine that has no other websites. `add` prints the access key once; give it to that person privately.

Then open the guide with the address at the end, once per browser. **Run your own code** appears, and the editor asks for the key:

`https://nenadlukic1.github.io/kmh_core_cpu_guide/pipeline-chart/?server=https://sim.example.com`

To show the editor to every visitor, put the address into `SERVER` in `pipeline-chart/own.js`. A key is still needed.

## Look after it

- Keys: `sudo python3 server.py list`, `add NAME` (again: a new key replaces the old one), `remove NAME`. A removed key stops working at once.
- Log: `journalctl -u xs-server` has names, times and results, never code.
- Update: `sudo git -C /opt/kmh_core_cpu_guide pull`, then run `setup.sh` again.

## The time estimate

Right after compiling, the server runs the code in QEMU, which counts the instructions in a moment but knows no cycles. From the count it estimates the time of the real simulation and shows it as a range. It does not start a run that would take more than an hour even at best, that never ends, or that needs more cycles than the cycle limit. The speed of the machine is measured again after every run. The range is rough: cache misses and long vector operations can make a run slower than that.

## How it keeps the server safe

- Every run has its own sandbox (bubblewrap): no network, no view of other processes, and of the server's files only `/usr` and the six scripts it needs. Code can say `.include "/etc/passwd"`, but the file is not there.
- The compiler and the simulator run separately. The compiler never sees `emu`, so `.incbin` cannot copy it into a result.
- Limits: 200,000 characters of code, 50 runs, 400,000 cycles, one hour (`--minutes` in `xs-server.service` changes it), 60 seconds and 2 GB of memory for the compiler. Three runs waiting or running per person, 20 waiting in all.
- Only the hash of a key is stored. A person sees only their own runs. The code is deleted when the run ends, the result one hour later. Results are kept in memory, so a restart loses them.
- The person who runs the server could read the code that people send. Tell them.
