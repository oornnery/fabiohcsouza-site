# Monitoring with Zabbix and Grafana

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Monitoring with Zabbix and Grafana |
| Working title (PT) | Monitoramento com Zabbix e Grafana |
| Slug | `zabbix-grafana` |
| Category | `observability` (Observability) |
| Tags | zabbix, grafana, monitoring, snmp, voip |
| Series | none |
| Project | none |
| Labs tools | `sip-response-codes` |
| State | outline |

## Reader and outcome

Someone setting up monitoring for servers and VoIP: after reading, they can wire hosts, items, triggers and a dashboard that answers the questions an on-call person asks.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Where did you use Zabbix and Grafana (what size, what for)? The `self-hosted` repo shows SigNoz, Prometheus and Grafana, not Zabbix, so say which is which.
- Question: What do you alert on, and what did you stop alerting on?
- Question: How do you monitor a SIP trunk or a PBX?

## Outline

1. Architecture: server, database, agent 2 or SNMP, proxy; where each runs.
1. Hosts, templates, items, triggers, and the difference between a trigger and an alert you act on.: 
1. VoIP checks: process and port checks, `icmpping`, SIP OPTIONS with a script item (link to the OPTIONS article), channel counts from the Asterisk CLI or AMI.
1. Grafana with the Zabbix data source plugin: one dashboard for a PBX and one for a server.
1. Alert design: thresholds, hysteresis, maintenance windows.
1. What went wrong: false positives, flapping, a dead check that looked green.

## Material to collect

- Screenshots of a Zabbix host and trigger and of a Grafana dashboard from a lab, with documentation addresses.
- The item definition for the OPTIONS check and its result when the PBX is down.
- Which versions you ran.

## References to check

- Zabbix documentation: https://www.zabbix.com/documentation/current/
- Grafana documentation: https://grafana.com/docs/

## Risks: what not to publish

- Real hosts, customer dashboards, alert history of a production system.
