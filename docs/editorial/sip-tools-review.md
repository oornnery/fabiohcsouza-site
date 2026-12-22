# SIP tools editorial review

The index is a troubleshooting route. A reader can follow the route from the network to a repeatable test or jump to the failure they see. Each tool keeps its own page when it answers a distinct question. Keep packet captures and full XML in the tools that display them. Put the fields to check and the expected result in the explanation.

| Post | Editorial decision |
| --- | --- |
| Network diagnostics | Start with DNS, route and capture. Send readers to the NAT guide when RTP differs across a boundary. |
| Subnet calculator | Keep the network, mask and usable range calculation as a lookup. |
| IP address converter | Keep address notation and reverse DNS here. Link to the subnet calculator for ranges. |
| SIP URI parser | Keep this as a quick check before trying to register or call. |
| Sonare call quality | Use the softphone to establish a baseline. Keep the capture analysis in the Wireshark guide. |
| SIP CLI clients | Keep a short comparison by task. Use SIPp for repeatable scenarios and retain this post for individual probes and calls. |
| SIP capture | Keep one walkthrough from the SIP dialog to RTP playback. Pass certificate problems to the TLS guide. |
| SIP call flow | Keep the paste-and-render tool for reading an existing trace after collection. |
| SIP message parser | Keep header-level inspection here. Pass call ordering and timing to the ladder. |
| PBX SIP logs | Keep commands for collecting logs close to the server. Correlate by Call-ID before pasting the trace into the ladder tool. |
| SIP response codes | Keep the lookup independent. Use registration for the worked 401 and 423 sequence. |
| SIP registration | Follow one challenge and check Contact, expiry and server logs. A missing response calls for checking both capture points. |
| Digest calculator | Keep as a reference for known test credentials and link it from registration. |
| SIP timers | Keep the parameter calculator. Use the troubleshooting guide to identify which timer matches a trace. |
| SIP over TLS and SRTP | Keep the certificate check and the negotiated SDP in one guide, with separate subsections. |
| E.164 normalizer | Keep the Brazilian numbering rules and the normalized output here. |
| Dial plan tester | Keep pattern matching separate from number normalization so the reader can check each step. |
| Caller ID headers | Keep privacy and asserted identity together. Center the example on how the identity changes between captures. |
| SDP inspector | Keep this as the starting point for the media addresses and negotiated payloads. |
| Codec negotiation | Keep offer and answer, transcoding and the T.38 switch. The codec comparison answers a different planning question. |
| Hold, transfer and early media | Keep one compact guide organized by symptom and show the request or response to find in each case. |
| NAT and one-way audio | Keep the walkthrough based on comparing the two RTP directions. Explain where to check when audio is absent. |
| DTMF analysis and event table | Merge the calculator with the Wireshark walkthrough. Keep event, sequence, duration and volume in the same example. |
| RTCP reports | Keep the receiver report as a bridge between the wire capture and the quality metrics. State whose direction each report describes. |
| VoIP quality | Keep MOS estimation and playback linked. Explain the source of each input and when delay is approximate. |
| Codec comparison | Keep static codec trade-offs available as a lookup after negotiation. |
| VoIP bandwidth | Keep packet overhead and concurrent-call capacity together. |
| Erlang B | Keep trunk blocking separate from link bandwidth. |
| SIPp scenarios | End the route with a repeatable test. Show commands and expected results in the article and expose the full XML through the generator. |
