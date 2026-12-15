package in.mastermc.delivery;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import org.bukkit.Bukkit;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.player.PlayerJoinEvent;
import org.bukkit.plugin.java.JavaPlugin;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

public final class MasterMCDeliveryPlugin extends JavaPlugin implements Listener {

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private final Set<String> inFlightKeys = ConcurrentHashMap.newKeySet();

    @Override
    public void onEnable() {
        saveDefaultConfig();
        Bukkit.getPluginManager().registerEvents(this, this);

        int interval = getConfig().getInt("poll-interval-seconds", 15);
        if (interval > 0) {
            long ticks = interval * 20L;
            Bukkit.getScheduler().runTaskTimerAsynchronously(this, () -> {
                for (Player online : Bukkit.getOnlinePlayers()) {
                    checkPendingDeliveriesAsync(online.getName());
                }
            }, ticks, ticks);
        }

        getLogger().info("MasterMCDelivery enabled for server-id: " + getServerId());
    }

    @EventHandler
    public void onPlayerJoin(PlayerJoinEvent event) {
        String playerName = event.getPlayer().getName();
        Bukkit.getScheduler().runTaskAsynchronously(this, () -> checkPendingDeliveriesAsync(playerName));
    }

    private String getServerId() {
        return getConfig().getString("server-id", "default").trim().toLowerCase();
    }

    private String getApiUrl() {
        String url = getConfig().getString("api-url", "").trim();
        while (url.endsWith("/")) {
            url = url.substring(0, url.length() - 1);
        }
        return url;
    }

    private String getApiSecret() {
        return getConfig().getString("api-secret", "").trim();
    }

    private void checkPendingDeliveriesAsync(String playerName) {
        String apiUrl = getApiUrl();
        String secret = getApiSecret();
        String serverId = getServerId();

        if (apiUrl.isEmpty() || secret.isEmpty() || secret.startsWith("REPLACE_")) {
            return;
        }

        try {
            String query = String.format(
                    "%s/api/deliveries/pending?server=%s&player=%s",
                    apiUrl,
                    URLEncoder.encode(serverId, StandardCharsets.UTF_8),
                    URLEncoder.encode(playerName, StandardCharsets.UTF_8)
            );

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(query))
                    .timeout(Duration.ofSeconds(10))
                    .header("Authorization", "Bearer " + secret)
                    .GET()
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                return;
            }

            JsonObject root = JsonParser.parseString(response.body()).getAsJsonObject();
            JsonArray deliveries = root.getAsJsonArray("deliveries");
            if (deliveries == null || deliveries.isEmpty()) {
                return;
            }

            for (JsonElement element : deliveries) {
                JsonObject delivery = element.getAsJsonObject();
                String orderId = delivery.get("orderId").getAsString();
                String flightKey = orderId + ":" + serverId;

                if (!inFlightKeys.add(flightKey)) {
                    continue;
                }

                JsonArray items = delivery.getAsJsonArray("items");
                Bukkit.getScheduler().runTask(this, () -> {
                    Player online = Bukkit.getPlayerExact(playerName);
                    if (online == null || !online.isOnline()) {
                        inFlightKeys.remove(flightKey);
                        return;
                    }

                    for (JsonElement itemEl : items) {
                        JsonObject itemObj = itemEl.getAsJsonObject();
                        String pkgId = itemObj.get("id").getAsString();
                        int qty = itemObj.get("quantity").getAsInt();

                        List<String> commands = getConfig().getStringList("packages." + pkgId);
                        for (String rawCmd : commands) {
                            String cmd = rawCmd
                                    .replace("{player}", online.getName())
                                    .replace("{quantity}", String.valueOf(qty));
                            Bukkit.dispatchCommand(Bukkit.getConsoleSender(), cmd);
                        }
                    }

                    getLogger().info("Delivered order " + orderId + " to " + online.getName() + " on " + serverId);
                    Bukkit.getScheduler().runTaskAsynchronously(this, () -> acknowledgeDelivery(orderId, serverId, flightKey));
                });
            }
        } catch (Exception ex) {
            getLogger().warning("Failed to check pending deliveries for " + playerName + ": " + ex.getMessage());
        }
    }

    private void acknowledgeDelivery(String orderId, String serverId, String flightKey) {
        try {
            String jsonBody = String.format("{\"orderId\":\"%s\",\"serverId\":\"%s\"}", orderId, serverId);
            HttpRequest ackReq = HttpRequest.newBuilder()
                    .uri(URI.create(getApiUrl() + "/api/deliveries/ack"))
                    .timeout(Duration.ofSeconds(10))
                    .header("Authorization", "Bearer " + getApiSecret())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .build();

            httpClient.send(ackReq, HttpResponse.BodyHandlers.ofString());
        } catch (Exception ex) {
            getLogger().warning("Failed to acknowledge order " + orderId + ": " + ex.getMessage());
        } finally {
            inFlightKeys.remove(flightKey);
        }
    }
}
