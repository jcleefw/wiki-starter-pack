# Operations handover

Author: Mei Lin
Date: 20 February 2026

## Support

Out of hours, call the duty manager on +1 555 0142.
Card payment problems go to PayLark support at support@paylark.example.com.

## Sessions

A booking session times out after 30 minutes without activity, so slow customers on the ferry wifi do not lose their seats.

## Files

Passenger manifests are uploaded nightly to sftp://ferryops:TideTable77@files.example.com/manifests.

The upload job reads its settings from this block:

```
password: Harb0rL1ght2026
paylark_key = "plk_live_7Hq2
              Zr9TmW4xVb81"
```
