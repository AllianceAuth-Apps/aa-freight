<div align="center">

<h1>Freight</h1>

[![release](https://img.shields.io/pypi/v/aa-freight?label=release)](https://pypi.org/project/aa-freight/)
[![python](https://img.shields.io/pypi/pyversions/aa-freight)](https://pypi.org/project/aa-freight/)
[![alliance auth](https://img.shields.io/badge/alliance_auth-4.x_%7C_5.x-blue)](https://gitlab.com/allianceauth/allianceauth)
[![CI/CD](https://github.com/AllianceAuth-Apps/aa-freight/actions/workflows/ci-cd.yaml/badge.svg)](https://github.com/AllianceAuth-Apps/aa-freight/actions/workflows/ci-cd.yaml)
[![codecov](https://codecov.io/github/AllianceAuth-Apps/aa-freight/graph/badge.svg?token=2SItpjDnGw)](https://codecov.io/github/AllianceAuth-Apps/aa-freight)

Run a freight service for your alliance or corporation.<br>
Built for Alliance Auth.

**[Installation](#installation)** · **[User Guide](#user-guide)** · **[Discord](https://discord.gg/zmh52wnfvM)**

<img src="https://raw.githubusercontent.com/AllianceAuth-Apps/aa-freight/main/assets/calculator.png" width="700" alt="Freight reward calculator">
<br><br>

</div>

## Features

- **Reward calculator**: Calculate the correct reward for a courier contract and copy the values into the game
- **Flexible pricing**: Define any number of routes, each with its own pricing for one or both directions, and adjust the volume prices of many routes at once
- **Contract lists**: Pilots see all contracts of the freight service, and customers see the status of their own
- **Contract check**: See at a glance whether a contract complies with the pricing of its route
- **Discord notifications**: Inform pilots about new contracts, and customers about the status of their contracts and any issues
- **Statistics**: See the key figures for your routes, pilots, pilot corporations and customers
- **Operation modes**: Run the service for your alliance or your corporation only, or open it to everyone
- **Languages**: Available in English and Russian, and partly in German

> [!NOTE]
> Freight is an app for [Alliance Auth](https://gitlab.com/allianceauth/allianceauth), the popular community platform for managing EVE Online groups. You need a running Alliance Auth installation to use it.

All contracts | Discord notification
:--: | :--:
[![All contracts](https://raw.githubusercontent.com/AllianceAuth-Apps/aa-freight/main/assets/all_contracts.png)](https://raw.githubusercontent.com/AllianceAuth-Apps/aa-freight/main/assets/all_contracts.png) | [![Discord notification](https://raw.githubusercontent.com/AllianceAuth-Apps/aa-freight/main/assets/discord_notification.png)](https://raw.githubusercontent.com/AllianceAuth-Apps/aa-freight/main/assets/discord_notification.png)
**Route statistics** | **Pilot statistics**
[![Route statistics](https://raw.githubusercontent.com/AllianceAuth-Apps/aa-freight/main/assets/statistics_routes.png)](https://raw.githubusercontent.com/AllianceAuth-Apps/aa-freight/main/assets/statistics_routes.png) | [![Pilot statistics](https://raw.githubusercontent.com/AllianceAuth-Apps/aa-freight/main/assets/statistics_pilots.png)](https://raw.githubusercontent.com/AllianceAuth-Apps/aa-freight/main/assets/statistics_pilots.png)

*All contracts and statistics shown are fake.*

### Limitations

- **One organization**: You can run the freight service for one alliance or corporation only, because the app supports a single contract handler
- **Pre-defined routes**: The app only supports pricing for routes that you have defined. It can't calculate a reward for any other route, e.g. based on the distance.

### Related apps

- [Discord Proxy](https://github.com/AllianceAuth-Apps/discordproxy): Send customer notifications as direct messages on Discord

## Installation

### Step 1 - Check prerequisites

To send customer notifications, you need the Discord service of Alliance Auth. All other features work without it.

### Step 2 - Install app

Make sure you are in the virtual environment (venv) of your Alliance Auth installation. Then install the newest release from PyPI:

```bash
pip install aa-freight
```

### Step 3 - Update EVE Online app

Add these scopes to the EVE Online app that your Alliance Auth installation uses for authentication:

```text
esi-contracts.read_corporation_contracts.v1
esi-universe.read_structures.v1
```

### Step 4 - Configure settings

Add `'freight'` to `INSTALLED_APPS`.

Add the following lines to your `local.py` to enable the periodic task:

```python
CELERYBEAT_SCHEDULE["freight_run_contracts_sync"] = {
    "task": "freight.tasks.run_contracts_sync",
    "schedule": 600,  # 10 minutes
}
```

The default operation mode is for an alliance. If you want to run the service for a corporation, set `FREIGHT_OPERATION_MODE` now. See [Operation modes](#operation-modes) for details.

You can add additional settings if you want to change any defaults or enable Discord notifications. See [Settings](#settings) for the full list.

### Step 5 - Finalize installation

Run migrations & copy static files:

```bash
python manage.py migrate
python manage.py collectstatic --noinput
```

Restart your supervisor services for Auth.

### Step 6 - Set up permissions

Give your users access to the app. See [Permissions](#permissions) for details.

### Step 7 - Set up the contract handler

The contract handler fetches the contracts of your alliance or corporation with the token of one character:

1. Open the app and click the setup button in the top right corner. It is named after your operation mode, e.g. **Setup My Alliance**.
2. Select the character. It must be your main or one of your alts, and a member of the alliance or corporation. It does not need any corporation roles.

The app then starts to fetch contracts. Wait a minute and reload the contract list to see the result.

### Step 8 - Define a pricing

Finally, define your first pricing on the admin site. See [Pricing](#pricing) for details.

Congratulations! You are now ready to use Freight!

## Updating

```bash
pip install -U aa-freight

python manage.py migrate

python manage.py collectstatic --noinput
```

Finally restart your AA supervisor services.

## User Guide

### Pricing

A pricing defines a route and how the reward for that route is calculated. You need at least one pricing to use the app. Create your pricings on the admin site under **Freight / Pricings**.

By default, a pricing applies to both directions of its route. To have different pricings for each direction, create one pricing per direction and turn off "Is bidirectional" for both.

A pricing needs at least one of these four price components:

Name | Description
-- | --
Price base | Base price in ISK. Shown as "Fix price" in the calculator if it is the only price component.
Price minimum | Minimum total price in ISK
Price markup from volume | Add-on price in ISK per m3 of volume
Price markup from collateral | Add-on price in percent of the collateral

The reward is the sum of the base price and both markups, but never less than the minimum price.

> [!TIP]
> For a route without a reward, set "Price base" to 0 and leave the other price components empty.

All other options are optional:

Name | Description
-- | --
Is active | Pricings that are not active are not used or shown
Is default | The default pricing is preselected in the calculator. Please mark only one pricing as default.
Is bidirectional | Whether the pricing applies to both directions of the route or only to the specified one
Price per volume modifier enabled | Whether the global price per volume modifier is used
Volume minimum | Minimum allowed volume in m3
Volume maximum | Maximum allowed volume in m3
Collateral minimum | Minimum required collateral in ISK
Collateral maximum | Maximum allowed collateral in ISK
Days to expire | Recommended days for contracts to expire
Days to complete | Recommended days for contract completion
Details | Additional instructions for customers, shown in the calculator

#### Price per volume modifier

With the price per volume modifier you can adjust the prices of many routes at once, e.g. when fuel prices change. It is a percentage that is added to the volume markup of all pricings that have "Price per volume modifier enabled" turned on. It can also be negative.

For example, with a volume markup of 200 ISK per m3 and a modifier of 10, customers pay 220 ISK per m3.

You set the modifier on the admin site under **Freight / Contract handler**.

### Locations

You can only select locations for a pricing that the app already knows. There are two ways to add a station or structure:

- **From a contract**: Create a courier contract between the locations in the game. They are added with the next contract sync.
- **By ID**: Click **Add Location** in the app and enter the ID of the station or structure

> [!TIP]
> To get the ID of a structure you can dock at, create a link to it in the game and copy that link into a text editor. See [this article](https://wiki.eveuniversity.org/How_to_get_ID) for a detailed guide.

### Contract check

The app checks whether contracts comply with the pricing of their route:

- The reward is not below the calculated reward
- The volume is within the minimum and maximum of the pricing
- The collateral is within the minimum and maximum of the pricing

The contract list shows the result in the "Contract Check" column. Contracts that passed have a green checkmark. Contracts with issues have a red warning sign, and you can see the issues by hovering over it. Contracts without a matching pricing are not checked.

### Discord notifications

There are two kinds of notifications. The color of a notification shows the result of the contract check: green for passed and red for failed.

- **Pilots**: Inform your freight pilots about new contracts in a Discord channel. To enable them, set `FREIGHT_DISCORD_WEBHOOK_URL` to the webhook of that channel.
- **Customers**: Inform the issuer when a contract is received, picked up, delivered or failed. If the contract has issues, the first notification asks the customer to correct them. To enable them, choose one of these options:
  - Channel: Set `FREIGHT_DISCORD_CUSTOMERS_WEBHOOK_URL` to the webhook of a Discord channel. Customers are mentioned in the message.
  - Direct message: Set up Discord Proxy as described below. This option is used if both are enabled.

Customers only get notifications if they have an active Discord account on Auth.

By default, there are no notifications for contracts without a matching pricing. To get notifications for all contracts, set `FREIGHT_NOTIFY_ALL_CONTRACTS = True`.

#### Setting up Discord Proxy

1. Install [Discord Proxy](https://github.com/AllianceAuth-Apps/discordproxy) in the same virtual environment as Alliance Auth and start its server. See the [installation guide](https://discordproxy.readthedocs.io/en/latest/operations.html#installation) for details.
2. Add `FREIGHT_DISCORDPROXY_ENABLED = True` to your `local.py`
3. Restart your supervisor services for Auth

### Operation modes

The operation mode defines which courier contracts the app processes. It ignores all other contracts.

Name | Assigned to | Issued by
-- | -- | --
`my_alliance` | Your alliance | Alliance members
`my_corporation` | Your corporation | Corporation members
`corp_in_alliance` | Your corporation | Alliance members
`corp_public` | Your corporation | Everyone

To switch to a different operation mode:

1. Delete the current contract handler on the admin site under **Freight / Contract handler**
2. Change `FREIGHT_OPERATION_MODE` in your `local.py`
3. Restart your supervisor services for Auth
4. Set up a new contract handler with the setup button in the app

> [!WARNING]
> Deleting the contract handler also deletes all its contracts, and with them your current statistics.

### Admin actions

You can run these actions on the admin site:

Page | Action | Description
-- | -- | --
Contract handler | Fetch contracts from Eve Online server | Sync the contracts now, without waiting for the periodic task
Contract handler | Send notifications for outstanding contracts | Send notifications again, even if they have been sent before
Contract handler | Update pricing info for all contracts | Match all contracts that are not completed with the current pricings again
Contracts | Send pilots notification for selected contracts to Discord | Send the pilot notification for these contracts again
Contracts | Send customer notification for selected contracts to Discord | Send the customer notification for these contracts again
Locations | Update selected locations from ESI | Update these locations, e.g. after a structure was renamed

## Permissions

Name | Purpose | Code
-- | -- | --
Can add / update locations | Add and update locations, i.e. stations and structures | `freight.add_location`
Can access this app | Access the app. Everyone who should use the app needs this permission, e.g. the Member state. | `freight.basic_access`
Can setup contract handler | Set up the character for syncing contracts. Should be limited to admins and leadership. The owner of that character must keep this permission, or the sync stops working. | `freight.setup_contract_handler`
Can use the calculator | Use the "Reward Calculator" and "My Contracts" pages. Usually given to everyone who has access to the app. | `freight.use_calculator`
Can view the contracts list | View the "All Contracts" page | `freight.view_contracts`
Can view freight statistics | View the "Statistics" page | `freight.view_statistics`

## Settings

You can change these settings by adding them to your `local.py`. All settings are optional.

Name | Description | Default
-- | -- | --
`DISCORDPROXY_HOST` | Host used to communicate with Discord Proxy. | `localhost`
`DISCORDPROXY_PORT` | Port used to communicate with Discord Proxy. | `50051`
`FREIGHT_APP_NAME` | Name of this app as shown in the Auth sidebar, page titles and as default avatar name for notifications. | `Freight`
`FREIGHT_CONTRACT_SYNC_GRACE_MINUTES` | Number of minutes until a delayed sync is recognized as an error. | `30`
`FREIGHT_DISCORDPROXY_ENABLED` | Whether to use Discord Proxy for sending customer notifications as direct messages. This requires the app Discord Proxy to be setup and running on your system and AA's Discord Services to be enabled. | `False`
`FREIGHT_DISCORD_AVATAR_NAME` | Will be shown as "user name" instead of what is configured as app name for notifications when defined. Optional. | `None`
`FREIGHT_DISCORD_CUSTOMERS_WEBHOOK_URL` | Webhook URL for the Discord channel where contract notifications for customers should appear. Optional. | `None`
`FREIGHT_DISCORD_DISABLE_BRANDING` | Turns off setting the name and avatar url for the webhook. Notifications will be posted by a bot called "Freight" with the logo of your organization as avatar image. | `False`
`FREIGHT_DISCORD_MENTIONS` | Optional mention string put in front of every notification to create pings. Typical values are: `@here` or `@everyone`. You can also mention roles, however you will need to add the role ID for that. The format is: `<@&role_id>` and you can get the role ID by entering `_<@role_name>` in a channel on Discord. See [this guide](https://www.reddit.com/r/discordapp/comments/580qib/how_do_i_mention_a_role_with_webhooks/) for details. | `None`
`FREIGHT_DISCORD_WEBHOOK_URL` | Webhook URL used for the Discord channel where contract notifications for pilots should appear. Optional. | `None`
`FREIGHT_ESI_TIMEOUT_ENABLED` | Whether ESI requests have a timeout. | `True`
`FREIGHT_FULL_ROUTE_NAMES` | Show full name of locations in route, e.g on calculator drop down. | `False`
`FREIGHT_HOURS_UNTIL_STALE_STATUS` | Defines after how many hours the status of a contract is considered to be stale. Customer notifications will not be sent for a contract status that has become stale. This setting also prevents the app from sending out customer notifications for old contracts. | `24`
`FREIGHT_NOTIFY_ALL_CONTRACTS` | Send Discord notifications about every contract, even if no pricing defined. | `False`
`FREIGHT_OPERATION_MODE` | Operation mode to use. See [Operation modes](#operation-modes) for the available modes and how to switch between them. | `my_alliance`
`FREIGHT_STATISTICS_MAX_DAYS` | Sets the number of days that are considered for creating the statistics. | `90`

## Support & Contribution

For bugs and feature requests, please open an [issue](https://github.com/AllianceAuth-Apps/aa-freight/issues). For questions, join our [Discord](https://discord.gg/zmh52wnfvM) server.

Contributions are welcome! Please discuss your idea on Discord first.

## Credits

"EVE", "EVE Online", "CCP", and all related logos and images are trademarks or registered trademarks of CCP hf.
