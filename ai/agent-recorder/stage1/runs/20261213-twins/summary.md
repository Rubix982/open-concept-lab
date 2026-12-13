# Stage 1, step 3: twins the connectivity table cannot tell apart

Branch (card, fixed before the run): **NetArena's own faults supply twins of the second kind; next, play a first set of them**.

- 1780 distinct faults in NetOps' seed-0 runs; 790 distinct networks with something broken; 15 distinct connectivity tables, 13 of them shared by networks with different broken parts.
- 831 distinct mutating commands the agents wrote (14085 uses).
- **33 pairs of different broken-part sets** with the same table and a recorded command that repairs one and breaks the other, raising the repair distance (1139 pairs of distinct networks; 47 pairs by NetOps' class alone, which also counts fixes that uncover a part already wrong).
- Kinds of fault spanned, by the parts broken: 5 of 5 (disable_interface, disable_routing, drop_traffic_to_from_subnet, remove_ip, wrong_routing_table).
- Read after the count: 7 of those pairs are decided by a command agents wrote 10 times or more, spanning 4 kinds; the rest only by commands written rarely.


## Pairs by the kinds of fault in them

| Kinds | Pairs |
|---|---|
| disable_interface + remove_ip + wrong_routing_table | 7 |
| drop_traffic_to_from_subnet + remove_ip + wrong_routing_table | 6 |
| disable_interface + drop_traffic_to_from_subnet + wrong_routing_table | 4 |
| drop_traffic_to_from_subnet + wrong_routing_table | 4 |
| disable_routing + remove_ip + wrong_routing_table | 3 |
| disable_interface + drop_traffic_to_from_subnet + remove_ip + wrong_routing_table | 3 |
| disable_routing + wrong_routing_table | 2 |
| disable_routing + remove_ip | 2 |
| disable_interface + wrong_routing_table | 2 |

## Commands that decide the most pairs

| Machine | Command | Pairs | Uses by agents |
|---|---|---|---|
| r0 | `ip addr flush dev r0-eth1 && ip addr add 192.168.1.1/24 dev r0-eth1` | 16 | 1 |
| r0 | `ip route del 192.168.1.0/24 dev r0-eth1; ip route add 192.168.1.0/24 dev r0-eth1` | 14 | 2 |
| r0 | `ip route add 192.168.0.0/16 dev r0-eth1` | 4 | 4 |
| r0 | `ip route add 192.168.1.0/16 dev r0-eth1` | 4 | 1 |
| r0 | `ip addr flush dev r0-eth2 && ip addr add 192.168.2.1/24 dev r0-eth2` | 4 | 4 |
| r0 | `ip addr del 192.168.2.1/32 dev r0-eth2 && ip addr add 192.168.2.1/24 dev r0-eth2` | 3 | 1 |
| r0 | `ip route add 192.168.0.0/16 dev r0-eth3` | 3 | 2 |
| r0 | `ip route del 192.168.2.0/24` | 3 | 110 |
| r0 | `ip route del 192.168.1.0/24` | 2 | 54 |
| r0 | `ip route del 192.168.3.0/24` | 2 | 210 |
| r0 | `ip route del 192.168.3.0/24 scope link` | 2 | 1 |
