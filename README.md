# CyberArena

**On-premises cyber range for security training**  
Emirul Iskandar · Computer System Security · UniKL MIIT · 2024

I built a virtual office network on a single university server so students could investigate security alerts in an isolated lab. In two guided exercises, students used traffic graphs and system logs to check whether their defensive actions worked.

[One-page case study](./docs/documents/CyberArena_Case_Study.pdf) · [Configuration guide](./CONFIGURATION.md) · [Download the guide (PDF)](./docs/documents/CyberArena_Configuration_Guide.pdf)

![CyberArena architecture. Windows and Ubuntu host events and Suricata network alerts feed Wazuh on the on-premises lab server. A separate CTFd portal on DigitalOcean provides exercise guides and scoring.](./docs/assets/architecture.png)

## Interactive portfolio

The [website files](./docs/) include a lab map, two guided investigations and an interactive setup guide. Select a lab component to open its configuration notes.

![CyberArena on mobile, showing the overview, architecture and student feedback](./screenshots/mobile.jpg)

## Security tools and configuration

Two controls handled different parts of the lab. Students enabled a **pfSense rule** to filter traffic between networks. For SSH events, **Wazuh Active Response** applied a temporary block on the endpoint that reported the event.

| Component | How I used it | Setup |
| --- | --- | --- |
| VMware ESXi and Rufus | Installed the hypervisor and separated the virtual machines into VLAN-backed port groups. | [Virtual network](./CONFIGURATION.md#vmware-esxi-and-vlans) |
| pfSense CE | Routed traffic, assigned addresses through DHCP and enforced firewall rules. | [Firewall and DHCP](./CONFIGURATION.md#pfsense-routing-and-firewall-policy) |
| Active Directory, Windows and Ubuntu | Built an office domain with two Windows clients, a small web service and a Linux SSH endpoint. | [Hosts and services](./CONFIGURATION.md#windows-and-ubuntu-endpoints) |
| Docker and Wazuh | Ran the manager, indexer and dashboard together. Agents collected host and sensor events. | [SIEM and agents](./CONFIGURATION.md#docker-and-wazuh) |
| Suricata | Inspected network traffic and forwarded EVE events through a Wazuh agent. | [Sensor integration](./CONFIGURATION.md#suricata-and-wazuh-integration) |
| Wireshark and Task Manager | Compared packet details with changes in Ethernet throughput. | [Network checks](./CONFIGURATION.md#network-detection-and-response) |
| Wazuh Active Response | Applied a 180-second local firewall block for the SSH rule used in this exercise. | [Response policy](./CONFIGURATION.md#ssh-alerts-and-active-response) |
| CTFd and DigitalOcean | Delivered guided, scored exercises from a separate cloud portal. | [Training portal](./CONFIGURATION.md#training-tools-and-ctfd) |

The guide also documents the roles of Kali Linux, Nmap, LOIC and Ncrack in the original exercises. Its walkthrough uses a harmless web page and sanitised logs to check monitoring and response.

## How I verified the lab

Each scenario had one detection check and one response check. **All four passed.**

| Scenario | Detection evidence | Response evidence |
| --- | --- | --- |
| Denial of service | Wazuh raised an alert as network traffic spiked. | Traffic on the affected host returned to normal after the firewall rule took effect. |
| Repeated SSH sign-in failures | Wazuh recorded the authentication failures. | The Wazuh active response log confirmed that the firewall blocked the source. |

## Student feedback

Fourteen UniKL MIIT students took part in user acceptance testing, including five who reported no prior cybersecurity experience. **Eleven of the 14 rated their overall learning experience 4 or 5 out of 5.**

Students asked for clearer instructions and more challenging questions. I would also automate the lab reset so that every group starts with the same host and network configuration.

## Project reference

*Building an On-Premises Cyber Range Lab for DoS and Password Brute Force Vulnerability Testing*. Final-year project for the Bachelor of Information Technology (Hons.) in Computer System Security, Universiti Kuala Lumpur, 2024.

The [test results and tool selection](./CONFIGURATION.md#test-results-and-tool-selection) section summarises Table 5.1 (pp. 85–86) and Figures 5.9–5.11 (pp. 87–89) of the report.

## Website setup

The static website runs from the `docs` directory. Open `docs/index.html` locally to view it. To publish it on GitHub Pages, select **Deploy from a branch** under **Settings → Pages**, choose the branch containing this project and the `/docs` folder, then save. Keep the folder structure intact.

[GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
