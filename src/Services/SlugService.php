<?php
declare(strict_types=1);

namespace App\Services;

use App\Core\Database;

class SlugService
{
    /**
     * Converte texto para slug URL-friendly (PT-BR aware: á→a, ç→c etc.)
     */
    public static function generate(string $text): string
    {
        $transliteration = [
            "á" => "a", "à" => "a", "ã" => "a", "â" => "a", "ä" => "a",
            "é" => "e", "è" => "e", "ê" => "e", "ë" => "e",
            "í" => "i", "ì" => "i", "î" => "i", "ï" => "i",
            "ó" => "o", "ò" => "o", "õ" => "o", "ô" => "o", "ö" => "o",
            "ú" => "u", "ù" => "u", "û" => "u", "ü" => "u",
            "ç" => "c", "ñ" => "n",
            "Á" => "a", "À" => "a", "Ã" => "a", "Â" => "a", "Ä" => "a",
            "É" => "e", "È" => "e", "Ê" => "e", "Ë" => "e",
            "Í" => "i", "Ì" => "i", "Î" => "i", "Ï" => "i",
            "Ó" => "o", "Ò" => "o", "Õ" => "o", "Ô" => "o", "Ö" => "o",
            "Ú" => "u", "Ù" => "u", "Û" => "u", "Ü" => "u",
            "Ç" => "c", "Ñ" => "n"
        ];
        $text = strtr($text, $transliteration);

        if (function_exists("iconv")) {
            $converted = iconv("UTF-8", "ASCII//TRANSLIT//IGNORE", $text);
            if ($converted !== false) {
                $text = $converted;
            }
        }

        $text = strtolower($text);
        $text = preg_replace("/[^a-z0-9]+/i", "-", $text) ?? "";
        $slug = trim($text, "-");

        return $slug !== "" ? $slug : "item-" . bin2hex(random_bytes(4));
    }

    /**
     * Garante unicidade do slug consultando o banco.
     */
    public static function unique(string $baseSlug, string $table, ?int $excludeId = null): string
    {
        $allowedTables = ["posts", "attachments", "categories", "tags"];
        if (!in_array($table, $allowedTables, true)) {
            throw new \InvalidArgumentException("Tabela não permitida para validação de slug: {$table}");
        }

        $db = Database::getInstance();
        $slug = $baseSlug;
        $counter = 1;

        while (true) {
            $sql = "SELECT id FROM `{$table}` WHERE `slug` = :slug";
            $params = [":slug" => $slug];

            if ($excludeId !== null) {
                $sql .= " AND `id` != :excludeId";
                $params[":excludeId"] = $excludeId;
            }

            $sql .= " LIMIT 1";

            $exists = $db->fetchOne($sql, $params);
            if (!$exists) {
                return $slug;
            }

            $counter++;
            $slug = "{$baseSlug}-{$counter}";
        }
    }
}
