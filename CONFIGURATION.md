# CyberArena

**Security tools and configuration**

Emirul Iskandar · Computer System Security · Universiti Kuala Lumpur, MIIT · 2024

[Project overview](./README.md) · [Download this guide (PDF)](./docs/documents/CyberArena_Configuration_Guide.pdf)

I built CyberArena to help students answer two questions. What evidence explains a security alert? How can we verify that a defensive action worked? The lab combined host logs, network monitoring and a separate training portal.

![Windows and Ubuntu events and Suricata network alerts flow to Wazuh. CTFd runs separately on DigitalOcean.](./docs/assets/architecture.png)

### How to use this guide

The build notes describe my 2024 final-year project. The numbered steps show how to configure and check the defensive components in a separate lab. They use example addresses and benign tests. Version numbers identify the original software. Choose supported releases for a new installation and follow the matching vendor documentation.

| Start here | What you will configure |
| --- | --- |
| [Virtual network](#vmware-esxi-and-vlans) and [pfSense](#pfsense-routing-and-firewall-policy) | Separate the office, sensor and monitoring networks. |
| [Endpoints](#windows-and-ubuntu-endpoints) and [Wazuh](#docker-and-wazuh) | Join the desktops to the domain and collect host events. |
| [Suricata](#suricata-and-wazuh-integration) and [network checks](#network-detection-and-response) | Follow one harmless web request from the sensor to the dashboard. |
| [SSH response](#ssh-alerts-and-active-response) and [CTFd](#training-tools-and-ctfd) | Review a host block and set up scored exercises. |
| [Evidence](#test-results-and-tool-selection) | Check the original results and identify the products evaluated. |

> The Wazuh commands and XML follow the 4.x layout used for this project. Check the syntax, service names and enrolment method before applying them to another major release.

*Report references · Abstract, p. xiv. Chapters 3–5, pp. 35–90. Page numbers follow the printed report.*

## VMware ESXi and VLANs

I installed VMware ESXi on one physical server. Table 3.1 specifies ESXi 8.0. Each virtual machine joined a network through its adapter’s port group.

### Prepare the host

1. Use a dedicated server with hardware virtualisation enabled. Verify its network and storage controllers against the ESXi release you plan to install. Back up existing data before selecting an installation disk.
2. Write the official ESXi installer ISO to a spare USB drive with Rufus. Verify the destination drive, boot the server from that USB drive and select the intended ESXi system disk.
3. Set up a management address, DNS and time synchronisation. Sign in to the ESXi Host Client from a trusted administrative workstation. Confirm the datastore and physical uplinks are visible.
4. In **Networking → Port groups**, create a group for each lab VLAN. The project used `vSwitch0`. For a rebuild, keep the exercise networks on an isolated virtual switch and restrict access to the management network.

### Map the virtual adapters

| Network | Original role | Configuration for a rebuild |
| --- | --- | --- |
| VLAN 20 | Office network | Attach the domain controller, both Windows clients and the Ubuntu endpoint. |
| VLAN 30 | Suricata | Connect the sensor management adapter. Give its capture adapter a separate copy of the traffic to inspect. |
| VLAN 40 | Wazuh | Attach the Ubuntu VM that hosts the manager, indexer and dashboard. |
| VLAN 50 | Guacamole label | Figure 4.6 labels this interface. Figure 4.8 shows no attached VM. Leave it unused unless you deploy a gateway. |

The report shows a group tagged `4095` on the standard switch. This setting passes VLAN tags to a guest. In the rebuild below, pfSense uses one virtual adapter per lab network. Assign each ordinary guest to its own VLAN-specific group and keep any trunk restricted to infrastructure that requires it.

### Check the build

Verify each VM’s adapter, port group and subnet. Table 3.2 lists 8 GB of RAM and 50 GB of storage for Wazuh, and two CPU cores and 4 GB of RAM for Suricata. Check the requirements of your selected releases before allocating resources.

> The hardware tables describe a GIGABYTE R161-340 series server with 16 Xeon Silver 4208 cores. Table 3.1 lists 1 TB of storage and Table 4.1 lists 2 TB. Both show 32 GB of RAM. The budget includes two extra 32 GB modules, but the final installed capacity is unconfirmed.

*Report references · Tables 3.1–3.3, pp. 39–45 and 59. Table 4.1 and Figures 4.3–4.8, pp. 62–67.*

Further reading · [Netgate ESXi deployment](https://docs.netgate.com/pfsense/en/latest/recipes/virtualize-esxi.html) · [Broadcom VLAN tagging](https://knowledge.broadcom.com/external/article?legacyId=2113783)

## pfSense routing and firewall policy

The project used pfSense CE 2.7.0 as a virtual router, firewall and DHCP server. The following plan keeps the project’s VLAN roles and uses substitute addresses for the walkthrough.

### Assign the interfaces

1. Install pfSense in a VM. Use a management LAN, an isolated or controlled WAN and one virtual adapter per lab port group. Match each adapter’s MAC address in ESXi to the interface in the pfSense console.
2. In **Interfaces → Assignments**, enable and label each optional lab interface. Apply the static gateways below. Restrict administration to the management network and keep console access available.
3. For the web check, put a test client on a separate isolated interface. One example is client `10.77.60.10/24` with gateway `10.77.60.1`. This additional segment lets a normal page request traverse the firewall.

| Example network | pfSense gateway | Fixed lab systems |
| --- | --- | --- |
| Office · VLAN 20 | `10.77.20.1/24` | Domain controller `10.77.20.10`, web PC `10.77.20.20`, Ubuntu `10.77.20.30` |
| Sensor · VLAN 30 | `10.77.30.1/24` | Suricata management interface `10.77.30.10` |
| Monitoring · VLAN 40 | `10.77.40.1/24` | Wazuh host `10.77.40.10` |

In **Services → DHCP Server**, enable a pool only where needed. For the example office network, use `10.77.20.100` through `10.77.20.149`. Give domain members the domain controller’s DNS address. Keep static addresses outside the pool.

### Apply the minimum inter-network rules

In **Firewall → Rules**, select the interface where the connection enters pfSense. Add narrowly scoped passes above a logged default deny. The port examples follow the project’s Wazuh 4.x deployment.

| Source | Destination | Purpose |
| --- | --- | --- |
| Enrolled hosts and sensor | Wazuh manager · TCP 1514 | Forward events. |
| New agents | Wazuh manager · TCP 1515 | Permit enrolment during setup. |
| Approved analyst workstation | Wazuh dashboard · TCP 443 | Review alerts over HTTPS. |
| Approved routed test client | Web PC · TCP 80 | Check the isolated training page. |

**Verify** · Check a DHCP lease, the DNS server and the default gateway. Use the pfSense firewall log to confirm the intended rule handled a new connection. Hosts on the same subnet can communicate without crossing this firewall.

*Report references · Section 4.3.2, pp. 64–67. Figure 4.19, p. 76. Figure 4.11, p. 70.*

Further reading · [Interface rules](https://docs.netgate.com/pfsense/en/latest/firewall/rule-methodology.html) · [DHCP](https://docs.netgate.com/pfsense/en/latest/services/dhcp/ipv4.html) · [Wazuh 4.7 ports](https://documentation.wazuh.com/4.7/getting-started/architecture.html)

## Windows and Ubuntu endpoints

The office network contained a Windows Server 2019 domain controller, two Windows 10 desktops and an Ubuntu endpoint. Table 3.2 lists Ubuntu 22.04.3 LTS for that endpoint. The examples use the private lab name `ad.example.test`.

### Active Directory and Windows clients

1. Assign the server its static address on VLAN 20. In **Server Manager → Add Roles and Features**, install Active Directory Domain Services and the management tools.
2. Select **Promote this server to a domain controller**. For a fresh lab, create a forest, enable DNS and store a unique Directory Services Restore Mode password privately. Restart and verify domain DNS.
3. Create standard lab users. Give the desktops unique names, point their DNS settings to the controller and join both to the lab domain. Restart each desktop and sign in with a test account.
4. On each joined desktop, run these PowerShell checks. Expect a DNS service record for the controller and `True` for the secure channel.

```powershell
Resolve-DnsName -Type SRV _ldap._tcp.dc._msdcs.ad.example.test
Test-ComputerSecureChannel
```

### PC2 · Web service

The report spells the web package “XAMMP”. This guide interprets it as XAMPP. I used a static HTML page on the second Windows PC to make a network event easy to observe.

1. In the XAMPP Control Panel, start Apache. Keep the service inside the lab and restrict the Windows firewall to the approved client.
2. Create `cyberarena-check.html` in Apache’s document root, typically `C:\xampp\htdocs`. Put a short test message in the file. Keep unrelated services stopped.
3. Open the page locally, then from the permitted routed client at `http://10.77.20.20/cyberarena-check.html`. Verify a successful entry in the Apache access log.

### PC3 · Ubuntu and SSH

Install OpenSSH Server on the Ubuntu lab endpoint. Restrict access to the authorised administration path and use a dedicated test account. Validate the configuration before starting the service. A normal approved sign-in should produce an entry in the journal.

```bash
sudo apt install openssh-server
sudo sshd -t
sudo systemctl enable --now ssh.service
sudo journalctl -u ssh.service -n 10 --no-pager
```

*Report references · Table 3.2, pp. 42–43. Figures 4.15–4.17 and Section 4.4, pp. 73–77.*

Further reading · [Microsoft AD DS](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/deploy/install-active-directory-domain-services--level-100-) · [Domain join](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/join-computer-to-domain) · [XAMPP](https://www.apachefriends.org/faq_windows.html) · [Ubuntu OpenSSH](https://documentation.ubuntu.com/server/how-to/security/openssh-server/)

## Docker and Wazuh

Figure 4.11 shows a single-node Wazuh 4.7.4 deployment on an Ubuntu VM. Docker ran three services. The manager analysed events, the indexer stored searchable alerts, and the dashboard gave students a way to investigate them.

### Start the monitoring stack

1. Place the Ubuntu VM on VLAN 40. Install Docker Engine and the Compose plugin from the official packages. Check `docker compose version` and `sysctl vm.max_map_count`. The Wazuh 4.7 guide specifies a map count of at least `262144`.
2. Obtain the official Wazuh Docker files for your chosen release. Use its `single-node` directory and matching image versions. Set unique credentials through the release’s credential workflow. Store secrets and private keys outside the public repository.
3. Review the ports published by Compose. Limit access to the lab’s approved sources. Restrict the manager API and indexer to the services or administrative hosts that require them.
4. On a fresh 4.x stack, validate Compose and generate certificates once. Preserve existing certificates when restarting a deployment. Start the stack and inspect its services.

```bash
docker compose config --quiet
docker compose -f generate-indexer-certs.yml run --rm generator
docker compose up -d
docker compose ps
```

**Verify** · Check that the manager, indexer and dashboard remain running. From the analyst workstation, sign in over HTTPS, verify the certificate and confirm that the dashboard can query the manager. Check `docker compose logs --tail=50` locally if a service keeps restarting.

### Enrol the Wazuh agents

1. From the dashboard’s agent deployment page, select each endpoint’s operating system and architecture. Supply the manager address and a distinct agent name. Use the generated installation instructions privately on the matching machine.
2. Enrol the domain controller, both Windows desktops, the Ubuntu endpoint and the Suricata VM. These are the defensive hosts for this walkthrough. Check that Windows Security events and the Ubuntu SSH authentication source are collected.
3. On Windows, start the Wazuh agent in **Services** and check its status in PowerShell. On Ubuntu, use the commands below. In the dashboard, verify the last connection time and a recent event for each host.

```powershell
Get-Service -DisplayName '*Wazuh*'
```

```bash
sudo systemctl enable --now wazuh-agent
sudo systemctl is-active wazuh-agent
```

> Figure 4.16 shows six agent records, three active and three disconnected. Track enrolment, live connectivity and actual event delivery separately.

*Report references · Figures 4.10–4.11, p. 70. Sections 4.3.5–4.3.6 and Figure 4.16, pp. 71–75.*

Further reading · [Docker on Ubuntu](https://docs.docker.com/engine/install/ubuntu/) · [Host settings](https://documentation.wazuh.com/4.7/deployment-options/docker/docker-installation.html) · [Single-node stack](https://documentation.wazuh.com/4.7/deployment-options/docker/wazuh-container.html) · [Agent packages](https://documentation.wazuh.com/4.7/installation-guide/wazuh-agent/index.html)

## Suricata and Wazuh integration

Suricata inspected network packets on a dedicated Ubuntu VM. The Wazuh agent on that VM read the resulting events and sent them to the manager. This is a separate path from the office computers’ own event logs.

### Give the sensor a traffic feed

1. Figure 3.2 proposes a SPAN feed. Configure a supported mirror of the office traffic to a dedicated sensor capture interface. On a distributed switch with port mirroring, select the monitored virtual ports as sources and the sensor capture port as the destination. Include both directions.
2. Keep management and agent communication on VLAN 30. If the switch lacks mirroring, use a supported lab tap or a saved packet capture to check the sensor offline. Figure 4.8 alone cannot establish how much traffic reached the sensor.
3. Install Suricata and its rule updater from the official Ubuntu packages or the Open Information Security Foundation’s stable repository. Use `ip -br link` to identify the capture interface. The report used `ens33`. Use the name attached to your actual feed.

### Configure the sensor

Edit `/etc/suricata/suricata.yaml`. Include `10.77.20.0/24` in `HOME_NET`. Set `interface` under `af-packet` to the capture adapter. Enable `eve-log` file output for alerts and flows. Update the rules and validate the file before starting the service.

```bash
sudo suricata-update
sudo suricata -T -c /etc/suricata/suricata.yaml
sudo systemctl enable suricata
sudo systemctl restart suricata
sudo systemctl is-active suricata
```

### Connect EVE to the sensor’s Wazuh agent

Figure 4.14 shows `syslog` for both the kernel log and the EVE file. Wazuh’s 4.7 integration guide uses `json` for EVE. Keep the kernel entry separate. Add or update one EVE entry inside `<ossec_config>` in the sensor’s `/var/ossec/etc/ossec.conf`.

```xml
<localfile>
  <log_format>json</log_format>
  <location>/var/log/suricata/eve.json</location>
</localfile>
```

Back up the file first. Check access to the EVE file, validate the agent configuration and restart the agent after a clean test.

```bash
sudo ls -l /var/log/suricata/eve.json
sudo /var/ossec/bin/wazuh-logcollector -t
sudo systemctl restart wazuh-agent
```

**Verify** · Look for an event from the monitored office network. A running service or a local sensor event alone cannot establish that the mirrored path works.

*Report references · Figure 3.2, p. 46. Figure 4.8, p. 67. Figures 4.12–4.14, pp. 71–72.*

Further reading · [Suricata setup](https://docs.suricata.io/en/latest/quickstart.html) · [ESXi traffic visibility](https://knowledge.broadcom.com/external/article/304453/identifying-virtual-machines-attempting.html) · [Wazuh EVE integration](https://documentation.wazuh.com/4.7/proof-of-concept-guide/integrate-network-ids-suricata.html)

## Network detection and response

In the original denial-of-service exercise, Windows Task Manager showed a traffic spike, Wireshark showed the packets and Wazuh raised an alert. The student enabled a pfSense rule and observed the traffic return to its normal rate.

### Check monitoring with a harmless page request

This walkthrough uses the lab page on PC2. It exercises alert delivery and firewall enforcement with one ordinary HTTP request. The results in Table 5.1 belong to the original exercise.

1. On the sensor, create a dedicated `local.rules` file. Choose a locally unique signature ID. Add its absolute path under the existing `rule-files` list in `suricata.yaml`, keeping the existing rule sources.
2. Add the following signature as one line. It matches the lab page path. Confirm that `HOME_NET` includes the web PC and that the local ID is free.

```text
alert http any any -> $HOME_NET any (msg:"CyberArena page check"; flow:established,to_server; http.uri; content:"/cyberarena-check.html"; sid:1000042; rev:1;)
```

3. Repeat the Suricata configuration test and restart from the previous section. Start a short Wireshark capture on PC2’s active Ethernet adapter. Load the page once from an approved client on a different routed network.
4. Match the observations below by time, source and destination. Keep the test data in the private lab.

| Observation point | Evidence to look for |
| --- | --- |
| PC2 and Wireshark | Apache records the page request. Apply `http.request.uri contains "cyberarena-check.html"` in Wireshark and check the request time. |
| Suricata | Find `CyberArena page check` in `eve.json` with event type `alert` and the local signature ID. |
| Wazuh 4.x | Filter by `rule.groups:suricata` and the sensor’s agent name. Match the signature and time. |
| Windows Task Manager | Compare **Performance → Ethernet** with Wireshark’s **Statistics → I/O Graphs**. One small request may be barely visible on the graph. |

### Check a pfSense block and restore access

1. On the test client’s ingress interface, place a temporary logged **Block** rule above the relevant pass rule. Limit it to that client, the web PC and TCP port 80.
2. Apply changes and open a fresh connection. Verify a matching block in the firewall log. A cached page or an existing connection can obscure the result.
3. Disable the temporary block, apply changes and verify a fresh request succeeds. Remove the test signature and revalidate the sensor when finished.

*Report references · Figures 4.17 and 4.19, pp. 75–76. Figures 5.1–5.5, pp. 81–83. The page-check signature is a new validation example.*

Further reading · [Local rules](https://docs.suricata.io/en/latest/rule-management/adding-your-own-rules.html) · [HTTP matching](https://docs.suricata.io/en/latest/rules/http-keywords.html) · [Wireshark filters](https://www.wireshark.org/docs/wsug_html_chunked/ChWorkBuildDisplayFilterSection.html) · [pfSense controls](https://docs.netgate.com/pfsense/en/latest/firewall/configure.html)

## SSH alerts and active response

The second exercise focused on the Ubuntu endpoint. I configured the Wazuh manager to ask the agent that generated an SSH alert to apply a temporary host firewall block. The earlier network exercise used a different control on pfSense.

### Confirm what the alert means

1. Verify the Ubuntu agent is connected. Check the SSH service journal and the authentication source collected by the agent. On a host that writes `/var/log/auth.log`, confirm the file receives current SSH events. Check for an existing collector before adding another.
2. Use the Wazuh 4.x dashboard’s ruleset test tool or `/var/ossec/bin/wazuh-logtest` on the manager. Paste one sanitised historical log line. Verify the decoder, source address and rule match without sending any SSH attempts.
3. Rule `5710` identifies a sign-in attempt for a nonexistent user in the 4.7 ruleset. A single such event can trigger this policy. Establish repetition from the sequence of events and their timestamps.

### Review the original manager configuration

Figure 4.22 shows these values. The example belongs inside `<ossec_config>` in the manager’s `/var/ossec/etc/ossec.conf`. For Docker, edit the persistent source mapped to the manager configuration and verify the running copy after applying changes.

```xml
<active-response>
  <command>firewall-drop</command>
  <location>local</location>
  <rules_id>5710</rules_id>
  <timeout>180</timeout>
</active-response>
```

| Setting | Operational meaning |
| --- | --- |
| `firewall-drop` | The response uses the endpoint’s local firewall. Verify that the command exists on the relevant agent and supports a timed reversal. |
| `local` | The agent that raised the event executes the command. Every qualifying agent under this manager policy may be affected. |
| `5710` and `180` | The rule ID selects the event. The timeout requests reversal after 180 seconds. It is separate from any detection time window. |

### Verify enforcement and recovery

Use an isolated test manager. Keep a console open, back up the settings and add trusted administration sources to the manager’s `white_list`. Inside the manager container, run `/var/ossec/bin/wazuh-analysisd -t` to check analysis settings. Resolve any errors before restarting the manager.

Use the endpoint’s `/var/ossec/logs/active-responses.log` and host firewall state to check execution and reversal. The report records response rule `651`. A ruleset test checks the event match only. If the block persists, restore the saved configuration and remove only the test block from the host console.

*Report references · Figure 4.22, p. 78. Figures 5.6–5.8, pp. 84–85. Table 5.1, pp. 85–86.*

Further reading · [Wazuh rule testing](https://documentation.wazuh.com/4.7/user-manual/ruleset/testing.html) · [Active response](https://documentation.wazuh.com/4.7/user-manual/reference/ossec-conf/active-response.html) · [Trusted sources](https://documentation.wazuh.com/4.7/user-manual/reference/ossec-conf/global.html) · [Configuration test](https://documentation.wazuh.com/4.7/user-manual/reference/daemons/wazuh-analysisd.html)

## Training tools and CTFd

I used CTFd on a DigitalOcean Droplet to provide instructions, record answers and unlock later questions. The office systems and security monitoring ran on the university server. The portal could guide an exercise independently of the lab’s network traffic.

### Configure the training portal

1. Provision a dedicated Linux host for CTFd. Use a cloud firewall to restrict administrative access and allow the intended participants to reach the HTTPS front end. Keep lab management interfaces private.
2. Install Docker Engine and Compose. Obtain the official CTFd release files. Set a strong, persistent `SECRET_KEY` privately in the deployment environment. Configure persistent database and upload storage.
3. Review the Compose port mappings. Place the portal behind an HTTPS reverse proxy with a valid certificate. The default Compose deployment requires a separate TLS setup. Start the services from the CTFd deployment directory and inspect their status.

```bash
docker compose config --quiet
docker compose up -d
docker compose ps
```

4. Complete the setup wizard with a private administrator account. In **Admin Panel → Challenges**, create two categories for the defensive exercises. Attach a sanitised guide, set a score and enter the expected answer for each question.
5. In **Requirements**, select the preceding challenge and hide the next one until the prerequisite is solved. Use a student account to verify visibility, answer validation, score changes and the unlock order.

### Example questions for a student

| Exercise | First question | Follow-up evidence |
| --- | --- | --- |
| Network monitoring | Which sensor signature matches the supplied event? | Identify the log entry showing the firewall decision. |
| SSH monitoring | Which endpoint reported the event? | Identify the response action and its configured duration. |

### Other tools in the project

The report describes Kali Linux as the exercise workstation, Nmap for service identification, LOIC for the traffic-disruption scenario and Ncrack for the SSH scenario. It also mentions Mono as a runtime. These are historical roles from the project.

For a defensive classroom session, provide a sanitised capture, example alerts and a short firewall log excerpt. Students can use Wireshark and Wazuh to reconstruct the timeline and submit the evidence in CTFd. Keep answer keys and live access details private.

*Report references · Table 3.2, pp. 42–45. Sections 3.5 and 4.3.3, pp. 46–54 and 68–69. Figures 4.23–4.24, pp. 78–79. Appendix C, pp. 100–103.*

Further reading · [CTFd installation](https://docs.ctfd.io/docs/deployment/installation/) · [Creating challenges](https://docs.ctfd.io/tutorials/challenges/creating-challenges/) · [Prerequisites](https://docs.ctfd.io/docs/challenges/requirements/) · [DigitalOcean firewall](https://docs.digitalocean.com/products/networking/firewalls/how-to/configure-rules/)

## Test results and tool selection

I used two kinds of evidence to assess the original build. Functional checks showed how the security controls behaved. Students then rated their own experience after trying all or part of an exercise.

### Four functional checks from Table 5.1

| Check | Evidence in the 2024 lab | Result |
| --- | --- | --- |
| Network detection | The endpoint’s Ethernet graph rose and Wazuh displayed a possible denial-of-service alert. The report records rule `86601`. | Pass |
| Network response | Traffic returned to its normal range after the pfSense rule took effect. | Pass |
| SSH detection | Wazuh displayed SSH authentication alerts, including rule `5710`. | Pass |
| SSH response | Wazuh reported a local firewall block under rule `651`. | Pass |

Treat these IDs as observations from the project. Check the description and decoded event in your installed ruleset. The diagram and test results cover different parts of the system. A dashboard screenshot by itself cannot prove complete packet visibility.

### Feedback from 14 students

Five respondents reported no prior cybersecurity experience. Eleven rated their overall learning experience 4 or 5 out of 5. Ten gave the same ratings for their perceived knowledge improvement. These are self-reported ratings from the post-use questionnaire.

Students asked for clearer instructions and more challenging questions. I would automate resets between sessions and add role-based desktop access so each group starts from a consistent lab state.

### Products reviewed in the literature

| Function | Used in CyberArena | Other products compared in Chapter 2 |
| --- | --- | --- |
| Hypervisor | VMware ESXi | Oracle VM Server and Microsoft Hyper-V Server |
| Virtual firewall | pfSense | OPNsense and VyOS |
| SIEM | Wazuh | Splunk and AlienVault OSSIM |
| Network monitoring | Suricata | Snort and Security Onion |

The literature review also discusses VirtualBox, VMware Workstation, public cloud platforms and a Metasploit exercise in Labtainers. Kibana, OpenVAS, Splunk Phantom and Shuffle appear in the comparison of integration options. The implementation evidence for the monitoring stack shows Wazuh Dashboard, Indexer and Manager with the Suricata sensor.

*Report references · Tables 2.3–2.6, pp. 26–33. Table 5.1, pp. 85–86. Figures 5.9–5.11, pp. 87–89. Section 6.3, p. 92. Appendix B, pp. 98–99.*

### Original project

Emirul Iskandar. *Building an On-Premises Cyber Range Lab for DoS and Password Brute Force Vulnerability Testing*. Bachelor of Information Technology (Hons.) in Computer System Security, Universiti Kuala Lumpur, 2024.
