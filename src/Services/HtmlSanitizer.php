<?php
declare(strict_types=1);

namespace App\Services;

class HtmlSanitizer
{
    private const ALLOWED_TAGS = [
        'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'mark',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'ul', 'ol', 'li', 'blockquote', 'pre', 'code',
        'a', 'img', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'span', 'div', 'sup', 'sub',
    ];

    /** @var array<string, string[]> */
    private const ALLOWED_ATTRS = [
        'a'   => ['href', 'target', 'rel', 'title'],
        'img' => ['src', 'alt', 'title', 'width', 'height'],
        'td'  => ['colspan', 'rowspan'],
        'th'  => ['colspan', 'rowspan'],
    ];

    public static function isSafeUrl(?string $url): bool
    {
        if ($url === null || trim($url) === '') {
            return false;
        }
        $trimmed = trim($url);
        if (str_starts_with($trimmed, '/') && !str_starts_with($trimmed, '//')) {
            return true;
        }
        $parsed = parse_url($trimmed);
        if (!is_array($parsed) || empty($parsed['scheme']) || empty($parsed['host'])) {
            return false;
        }
        return in_array(strtolower($parsed['scheme']), ['http', 'https'], true);
    }

    public static function isHttpsUrl(?string $url): bool
    {
        if ($url === null || trim($url) === '') {
            return false;
        }
        $trimmed = trim($url);
        if (filter_var($trimmed, FILTER_VALIDATE_URL) === false) {
            return false;
        }
        $parsed = parse_url($trimmed);
        if (!is_array($parsed) || empty($parsed['scheme']) || empty($parsed['host'])) {
            return false;
        }
        return strtolower($parsed['scheme']) === 'https';
    }

    public static function sanitize(?string $html): ?string
    {
        if ($html === null || trim($html) === '') {
            return $html;
        }

        if (!class_exists(\DOMDocument::class)) {
            return strip_tags($html, '<p><br><strong><em><ul><ol><li><a><h2><h3><h4><blockquote><code><pre>');
        }

        $prev = libxml_use_internal_errors(true);
        $dom  = new \DOMDocument('1.0', 'UTF-8');
        $wrapped = '<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body><div id="__sanitizer_root">' . $html . '</div></body></html>';
        $dom->loadHTML($wrapped, LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
        libxml_clear_errors();
        libxml_use_internal_errors($prev);

        $root = $dom->getElementById('__sanitizer_root');
        if (!$root) {
            return strip_tags($html);
        }

        self::sanitizeNode($root);

        $out = '';
        foreach ($root->childNodes as $child) {
            $out .= $dom->saveHTML($child);
        }

        return trim($out);
    }

    private static function sanitizeNode(\DOMNode $node): void
    {
        $toRemove = [];

        foreach (iterator_to_array($node->childNodes) as $child) {
            if ($child instanceof \DOMElement) {
                $tag = strtolower($child->tagName);

                if (in_array($tag, ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'svg', 'math'], true)) {
                    $toRemove[] = $child;
                    continue;
                }

                if (!in_array($tag, self::ALLOWED_TAGS, true)) {
                    // Unwrap tag keeping text/children
                    self::sanitizeNode($child);
                    while ($child->firstChild) {
                        $node->insertBefore($child->firstChild, $child);
                    }
                    $toRemove[] = $child;
                    continue;
                }

                $allowedAttrs = self::ALLOWED_ATTRS[$tag] ?? [];
                foreach (iterator_to_array($child->attributes) as $attr) {
                    $attrName = strtolower($attr->nodeName);
                    if (!in_array($attrName, $allowedAttrs, true)) {
                        $child->removeAttribute($attr->nodeName);
                        continue;
                    }
                    if (($attrName === 'href' || $attrName === 'src') && !self::isSafeUrl($attr->nodeValue)) {
                        $child->removeAttribute($attr->nodeName);
                    }
                }

                if ($tag === 'img' && !$child->hasAttribute('src')) {
                    $toRemove[] = $child;
                    continue;
                }

                if ($tag === 'a') {
                    if (!$child->hasAttribute('href')) {
                        self::sanitizeNode($child);
                        while ($child->firstChild) {
                            $node->insertBefore($child->firstChild, $child);
                        }
                        $toRemove[] = $child;
                        continue;
                    }
                    $child->setAttribute('rel', 'noopener noreferrer');
                }

                self::sanitizeNode($child);
            }
        }

        foreach ($toRemove as $rm) {
            $node->removeChild($rm);
        }
    }
}
