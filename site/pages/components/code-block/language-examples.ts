export const languageExamples = [
  {
    label: "TSX", value: "tsx", filename: "SaveButton.tsx",
    code: `import { Button } from "@idenflu/idf-ui-react";

// 선택한 항목이 있을 때만 저장
function SaveButton({ count = 0 }) {
  return (
    <Button disabled={!count} color="primary">
      {count}건 저장
    </Button>
  );
}`,
  },
  {
    label: "JSX", value: "jsx", filename: "Inbox.jsx",
    code: `import { Chip } from "@idenflu/idf-ui-react";

// 알림이 있을 때만 표시
function Inbox({ unread = 2 }) {
  if (!unread) return null;
  return <Chip color="info">
    {unread}개의 새 알림
  </Chip>;
}`,
  },
  {
    label: "TypeScript", value: "typescript", filename: "order-total.ts",
    code: `type Order = {
  id: number;
  amount: number;
};

// 결제 금액 합산
export function total(orders: Order[]) {
  return orders.reduce(
    (sum, order) => sum + order.amount, 0
  );
}`,
  },
  {
    label: "JavaScript", value: "javascript", filename: "members.js",
    code: `// 활성 멤버만 표시
export async function members(teamId) {
  const url = "/api/teams/" + teamId;
  const res = await fetch(url);
  if (!res.ok) throw new Error("조회 실패");

  const { users } = await res.json();
  return users.filter(user => user.active);
}`,
  },
  {
    label: "HTML", value: "html", filename: "invite.html",
    code: `<!-- 멤버 초대 -->
<form action="/invite" method="post">
  <label for="email">이메일 주소</label>
  <input id="email" name="email"
    type="email" required />
  <button type="submit">
    초대하기
  </button>
</form>`,
  },
  {
    label: "CSS", value: "css", filename: "members.css",
    code: `/* 반응형 목록 */
.members {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--ids-space-04);
  color: #1c1c1c;
}

@media (width < 640px) {
  .members { grid-template-columns: 1fr; }
}`,
  },
  {
    label: "SCSS", value: "scss", filename: "tabs.scss",
    code: `$accent: #1062d3;

// 선택된 탭
.tabs {
  display: flex;
  gap: 12px;

  &[data-active] {
    border-bottom: 2px solid $accent;
  }
}`,
  },
  {
    label: "JSON", value: "json", filename: "project.json",
    code: `{
  "project": "Atlas",
  "owner": "김하늘",
  "members": 24,
  "isActive": true,
  "tags": ["design", "web"],
  "settings": {
    "theme": "dark",
    "limit": null
  }
}`,
  },
  {
    label: "XML", value: "xml", filename: "report.xml",
    code: `<?xml version="1.0" encoding="UTF-8"?>
<!-- 정기 보고서 -->
<report name="Weekly" active="true">
  <team id="24">디자인</team>
  <schedule>
    <day>Monday</day>
    <hour>9</hour>
  </schedule>
</report>`,
  },
  {
    label: "YAML", value: "yaml", filename: "preview.yml",
    code: `# 문서 미리보기
project: "Design Studio"
version: 2
preview:
  enabled: true
  port: 4173
  themes:
    - light
    - dark`,
  },
  {
    label: "Markdown", value: "markdown", filename: "README.md",
    code: `# 컴포넌트 안내

**저장** 버튼은 한 번만 누릅니다.

- 일반 상태
- 로딩 상태
- 비활성 상태

[사용 예제](./examples)`,
  },
  {
    label: "SQL", value: "sql", filename: "order-totals.sql",
    code: `-- 활성 팀별 주문 금액
SELECT team_id, SUM(amount) AS total
FROM orders
WHERE status = 'paid'
  AND amount > 0
GROUP BY team_id
HAVING COUNT(*) >= 3
ORDER BY total DESC
LIMIT 10;`,
  },
  {
    label: "GraphQL", value: "graphql", filename: "projects.graphql",
    code: `# 최신 프로젝트 목록
query Projects($limit: Int = 10) {
  projects(first: $limit, active: true) {
    id
    name
    owner {
      displayName
    }
  }
}`,
  },
  {
    label: "Shell (Bash)", value: "bash", filename: "test.sh",
    code: `#!/usr/bin/env bash
set -eu

# 실행할 브라우저 선택
browser="\${1:-chromium}"
echo "Testing: $browser"

npm run build
npx playwright test --browser="$browser"`,
  },
  {
    label: "Dockerfile", value: "docker", filename: "Dockerfile",
    code: `# 정적 사이트 빌드
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html`,
  },
  {
    label: "Python", value: "python", filename: "invoice.py",
    code: `from dataclasses import dataclass

@dataclass
class Invoice:
    amount: int
    paid: bool = False

    # 미납 금액만 계산
    def balance(self) -> int:
        return 0 if self.paid else self.amount`,
  },
  {
    label: "Java", value: "java", filename: "Cart.java",
    code: `import java.util.List;

public class Cart {
    // 합계 계산
    public int total(List<Integer> prices) {
        return prices.stream()
            .filter(price -> price > 0)
            .mapToInt(Integer::intValue)
            .sum();
    }
}`,
  },
  {
    label: "C", value: "c", filename: "main.c",
    code: `#include <stdio.h>

// 수량별 합계
int main(void) {
    const int price = 2400;
    int count = 3;
    printf("Total: %d\\n", price * count);
    return 0;
}`,
  },
  {
    label: "C++", value: "cpp", filename: "total.cpp",
    code: `#include <numeric>
#include <vector>

// 수량의 합
int total(const std::vector<int>& items) {
    return std::accumulate(
        items.begin(), items.end(), 0
    );
}`,
  },
  {
    label: "C#", value: "csharp", filename: "Receipt.cs",
    code: `using System.Linq;

public record Order(int Amount, bool Paid);

public class Receipt
{
    public int Total(Order[] orders) =>
        orders.Where(o => o.Paid)
              .Sum(o => o.Amount);
}`,
  },
  {
    label: "Go", value: "go", filename: "main.go",
    code: `package main

import "fmt"

// 팀 인원 출력
func main() {
    members := []string{"유진", "지원"}
    count := len(members)
    fmt.Printf("총 %d명\\n", count)
}`,
  },
  {
    label: "Rust", value: "rust", filename: "main.rs",
    code: `// 사용 가능한 재고
fn available(stock: i32, used: i32) -> i32 {
    (stock - used).max(0)
}

fn main() {
    let count = available(20, 8);
    println!("남은 수량: {count}");
}`,
  },
  {
    label: "PHP", value: "php", filename: "total.php",
    code: `<?php

// 주문 합계
function total(array $orders): int
{
    $sum = 0;
    foreach ($orders as $order) {
        $sum += $order['amount'];
    }
    return $sum;
}`,
  },
  {
    label: "Ruby", value: "ruby", filename: "plan.rb",
    code: `# 구독 상태
class Plan
  def initialize(name)
    @name = name
  end

  def active?
    @name != "expired"
  end
end`,
  },
  {
    label: "Swift", value: "swift", filename: "Inbox.swift",
    code: `import SwiftUI

struct Inbox: View {
    let count: Int

    var body: some View {
        Text("새 알림 \\(count)건")
            .foregroundStyle(.blue)
    }
}`,
  },
  {
    label: "Kotlin", value: "kotlin", filename: "Users.kt",
    code: `data class User(
    val name: String,
    val active: Boolean = true
)

// 활성 멤버
fun names(items: List<User>): List<String> =
    items.filter { it.active }
         .map { it.name }`,
  },
  {
    label: "Dart", value: "dart", filename: "main.dart",
    code: `// 장바구니 합계
int total(List<int> prices) {
  return prices.fold(0, (a, b) => a + b);
}

void main() {
  final sum = total([2400, 1600]);
  print('합계: $sum');
}`,
  },
];
