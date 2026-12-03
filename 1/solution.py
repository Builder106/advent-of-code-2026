f = open("input.txt")
lines = f.readlines()

count = {}
for num in lines:
   num = int(num)
   if num in count:
      count[num] += 1
   else:
      count[num] = 1

items = []
for num in count:
   items.append((count[num], num))

items.sort()

ans = items[0][1] * items[1][1] * items[2][1]
print(ans)