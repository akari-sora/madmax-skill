-- ASCII Mandelbrot, 72x30, fixed iteration cap; prints one row at a time.
local W, H, MAXI = 72, 30, tonumber(arg and arg[1]) or 400
local chars = " .:-=+*#%@"
local t = {}
for y = 0, H - 1 do
  local ci = (y / H) * 2.4 - 1.2
  local row = {}
  for x = 0, W - 1 do
    local cr = (x / W) * 3.3 - 2.3
    local zr, zi, i = 0.0, 0.0, 0
    while i < MAXI and zr * zr + zi * zi < 4.0 do
      zr, zi = zr * zr - zi * zi + cr, 2.0 * zr * zi + ci
      i = i + 1
    end
    local k = (i == MAXI) and #chars or (i % (#chars - 1)) + 1
    row[#row + 1] = chars:sub(k, k)
  end
  io.write(table.concat(row), "\n")
end
