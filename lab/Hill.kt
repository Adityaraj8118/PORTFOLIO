fun hillHeight(name: String): Int {
    val h = name.toByteArray().fold(0) { h, byte ->
        (h * 31 + (byte.toInt() and 0xFF)) % 997
    }
    return 40 + h % 60
}

fun main(names: Array<String>) {
    names.forEach { println("$it ${hillHeight(it)}") }
}
