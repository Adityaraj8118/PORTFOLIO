<?php
function hill_height(string $name): int
{
    $h = 0;
    foreach (str_split($name) as $char) {
        $h = ($h * 31 + ord($char)) % 997;
    }
    return 40 + $h % 60;
}

foreach (array_slice($argv, 1) as $name) {
    echo $name, ' ', hill_height($name), PHP_EOL;
}
